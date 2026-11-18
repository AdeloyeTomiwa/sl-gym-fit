from datetime import datetime, timezone

from app.extensions import db
from app.models import Branch, Invoice, MembershipPlan, Payment, User


def _headers(client, email, role):
    client.post(
        '/api/v1/auth/register',
        json={
            'email': email,
            'full_name': role.replace('_', ' ').title(),
            'password': 'securepass123',
            'role': 'member',
            'terms_accepted': True,
        },
    )
    user = User.query.filter_by(email=email).one()
    user.role = role
    db.session.commit()
    response = client.post('/api/v1/auth/login', json={'email': email, 'password': 'securepass123'})
    return {'Authorization': f'Bearer {response.get_json()["access_token"]}'}, user


def _records(client):
    finance_headers, _ = _headers(client, 'finance@example.com', 'finance_admin')
    member_headers, member = _headers(client, 'member@example.com', 'member')
    branch = Branch(name='Finance Abuja', city='Abuja', state='FCT')
    plan = MembershipPlan(
        name='Finance Plan', price_kobo=9000000, duration_days=30, booking_limit_per_week=4
    )
    db.session.add_all([branch, plan])
    db.session.flush()
    paid = Payment(
        user_id=member.id,
        plan_id=plan.id,
        home_branch_id=branch.id,
        billing_email=member.email,
        amount_kobo=9000000,
        currency='NGN',
        status='paid',
        paystack_reference='finance-paid-ref',
        paid_at=datetime.now(timezone.utc),
    )
    failed = Payment(
        user_id=member.id,
        plan_id=plan.id,
        home_branch_id=branch.id,
        billing_email=member.email,
        amount_kobo=9000000,
        currency='NGN',
        status='failed',
        paystack_reference='finance-failed-ref',
    )
    db.session.add_all([paid, failed])
    db.session.flush()
    invoice = Invoice(
        invoice_number='INV-FINANCE-1',
        user_id=member.id,
        amount_kobo=paid.amount_kobo,
        currency='NGN',
        status='paid',
        issued_at=datetime.now(timezone.utc),
        paid_at=datetime.now(timezone.utc),
    )
    paid.invoice = invoice
    db.session.commit()
    return finance_headers, member_headers, paid, failed, branch


def test_finance_list_filters_details_and_enforces_rbac(client, app):
    finance, member, paid, _, branch = _records(client)
    denied = client.get('/api/v1/admin/payments', headers=member)
    assert denied.status_code == 403
    response = client.get(
        f'/api/v1/admin/payments?status=paid&branch_id={branch.id}&search=finance-paid',
        headers=finance,
    )
    assert response.status_code == 200
    body = response.get_json()
    assert [item['reference'] for item in body['items']] == ['finance-paid-ref']
    assert body['summary']['gross_revenue_kobo'] == 9000000
    assert body['items'][0]['invoice']['number'] == 'INV-FINANCE-1'
    detail = client.get(f'/api/v1/admin/payments/{paid.id}', headers=finance)
    assert detail.status_code == 200
    assert detail.get_json()['member']['email'] == 'member@example.com'


def test_full_refund_is_validated_persisted_and_idempotent(client, app, monkeypatch):
    finance, _, paid, failed, _ = _records(client)
    calls = []

    def fake_refund(self, reference, amount):
        calls.append((reference, amount))
        return {'status': 'processed', 'transaction': reference, 'amount': amount}

    monkeypatch.setattr(
        'app.services.finance_service.PaystackClient.refund_transaction', fake_refund
    )
    invalid = client.post(f'/api/v1/admin/payments/{failed.id}/refund', headers=finance)
    assert invalid.status_code == 400
    first = client.post(f'/api/v1/admin/payments/{paid.id}/refund', headers=finance)
    second = client.post(f'/api/v1/admin/payments/{paid.id}/refund', headers=finance)
    assert first.status_code == second.status_code == 200
    assert first.get_json()['status'] == 'refunded'
    assert first.get_json()['invoice']['status'] == 'void'
    assert calls == [('finance-paid-ref', 9000000)]


def test_finance_date_and_status_validation(client, app):
    finance, _, _, _, _ = _records(client)
    assert client.get('/api/v1/admin/payments?status=unknown', headers=finance).status_code == 400
    assert (
        client.get(
            '/api/v1/admin/payments?date_from=2026-09-30&date_to=2026-09-01', headers=finance
        ).status_code
        == 400
    )
