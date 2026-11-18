from app.extensions import db
from app.models import Membership, MembershipPlan, Payment, User


def member_session(client):
    client.post(
        '/api/v1/auth/register',
        json={
            'email': 'scenario@example.com',
            'full_name': 'Scenario Member',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    login = client.post(
        '/api/v1/auth/login',
        json={
            'email': 'scenario@example.com',
            'password': 'securepass123',
        },
    )
    user = User.query.filter_by(email='scenario@example.com').one()
    return user, {'Authorization': f'Bearer {login.get_json()["access_token"]}'}


def pending_payment(client):
    user, headers = member_session(client)
    plan = MembershipPlan(
        name='Scenario Plan',
        price_kobo=500000,
        joining_fee_kobo=50000,
        duration_days=30,
        booking_limit_per_week=3,
    )
    db.session.add(plan)
    db.session.flush()
    payment = Payment(
        user_id=user.id,
        plan_id=plan.id,
        amount_kobo=550000,
        currency='NGN',
        status='pending',
        paystack_reference='scenario-reference',
        billing_email='receipt@example.com',
    )
    db.session.add(payment)
    db.session.commit()
    return user, plan, payment, headers


def gateway_result(status):
    return {
        'reference': 'scenario-reference',
        'status': status,
        'amount': 550000,
        'currency': 'NGN',
    }


def test_success_creates_paid_invoice_receipt_and_membership(client, monkeypatch):
    user, plan, payment, headers = pending_payment(client)
    monkeypatch.setattr(
        'app.services.paystack_service.PaystackClient.verify_transaction',
        lambda _self, _reference: gateway_result('success'),
    )
    response = client.post('/api/v1/payments/verify/scenario-reference', headers=headers)
    assert response.status_code == 200
    assert response.get_json()['status'] == 'paid'
    invoice = client.get('/api/v1/payments/invoice/scenario-reference', headers=headers)
    assert invoice.status_code == 200
    assert invoice.get_json()['status'] == 'paid'
    assert invoice.get_json()['amount_kobo'] == 550000
    assert (
        client.get('/api/v1/payments/receipt/scenario-reference', headers=headers).status_code
        == 200
    )
    membership = Membership.query.filter_by(user_id=user.id, plan_id=plan.id).one()
    assert payment.activated_membership_id == membership.id


def test_failed_and_interrupted_payments_do_not_activate(client, monkeypatch):
    user, _, payment, headers = pending_payment(client)
    monkeypatch.setattr(
        'app.services.paystack_service.PaystackClient.verify_transaction',
        lambda _self, _reference: gateway_result('failed'),
    )
    failed = client.post('/api/v1/payments/verify/scenario-reference', headers=headers)
    assert failed.get_json()['status'] == 'failed'
    assert Membership.query.filter_by(user_id=user.id).count() == 0

    payment.status = 'pending'
    db.session.commit()
    monkeypatch.setattr(
        'app.services.paystack_service.PaystackClient.verify_transaction',
        lambda _self, _reference: gateway_result('pending'),
    )
    interrupted = client.post('/api/v1/payments/verify/scenario-reference', headers=headers)
    assert interrupted.get_json()['status'] == 'pending'
    assert Membership.query.filter_by(user_id=user.id).count() == 0


def test_invalid_and_already_processed_references_are_idempotent(client, monkeypatch):
    _, _, payment, headers = pending_payment(client)
    assert (
        client.post('/api/v1/payments/verify/missing-reference', headers=headers).status_code == 404
    )
    calls = {'count': 0}

    def verify(_self, _reference):
        calls['count'] += 1
        return gateway_result('success')

    monkeypatch.setattr('app.services.paystack_service.PaystackClient.verify_transaction', verify)
    assert (
        client.post('/api/v1/payments/verify/scenario-reference', headers=headers).status_code
        == 200
    )
    assert (
        client.post('/api/v1/payments/verify/scenario-reference', headers=headers).status_code
        == 200
    )
    assert calls['count'] == 1
    assert Membership.query.filter_by(user_id=payment.user_id).count() == 1
