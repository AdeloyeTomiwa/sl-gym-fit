import hashlib
import hmac


def _auth_headers(client, email='payer@example.com', role='member'):
    register_payload = {
        'email': email,
        'full_name': 'Payer User',
        'password': 'securepass123',
        'role': 'member',
        'terms_accepted': True,
    }
    client.post('/api/v1/auth/register', json=register_payload)
    if role != 'member':
        from app.extensions import db
        from app.models import User

        user = User.query.filter_by(email=email).one()
        user.role = 'super_admin'
        db.session.commit()
    login = client.post('/api/v1/auth/login', json={'email': email, 'password': 'securepass123'})
    token = login.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


def test_payment_initialize_ignores_frontend_amount_and_issues_receipt_after_verify(client, app):
    admin_headers = _auth_headers(client, email='admin@example.com', role='admin')
    member_headers = _auth_headers(client)

    plan = client.post(
        '/api/v1/plans',
        headers=admin_headers,
        json={
            'name': 'Starter',
            'price_kobo': 250000,
            'duration_days': 30,
            'booking_limit_per_week': 4,
        },
    )
    assert plan.status_code == 201
    plan_id = plan.get_json()['id']

    init_res = client.post(
        '/api/v1/payments',
        headers=member_headers,
        json={
            'plan_id': plan_id,
            'amount_kobo': 1,
            'user_id': 999999,
            'paystack_reference': 'client-controlled-reference',
            'email': 'attacker@example.com',
        },
    )
    assert init_res.status_code == 201
    payment = init_res.get_json()
    assert payment['amount_kobo'] == 250000
    assert payment['paystack_reference'] != 'client-controlled-reference'

    from app.models import Payment, User

    persisted = Payment.query.filter_by(paystack_reference=payment['paystack_reference']).one()
    payer = User.query.filter_by(email='payer@example.com').one()
    assert persisted.user_id == payer.id
    assert persisted.amount_kobo == 250000

    reference = payment['paystack_reference']
    verify_res = client.post(f'/api/v1/payments/{reference}/verify', headers=member_headers)
    assert verify_res.status_code == 200

    receipt_res = client.get(f'/api/v1/invoices/{reference}/receipt', headers=member_headers)
    assert receipt_res.status_code == 200
    receipt = receipt_res.get_json()
    assert receipt['receipt_number'].startswith('RCPT-')
    invoice_res = client.get(f'/api/v1/invoices/{reference}', headers=member_headers)
    assert invoice_res.status_code == 200
    assert invoice_res.get_json()['status'] == 'paid'


def test_paystack_webhook_is_idempotent(client, app):
    app.config['PAYSTACK_ALLOW_MOCK'] = True
    app.config['PAYSTACK_WEBHOOK_SECRET'] = 'test-webhook-secret'

    admin_headers = _auth_headers(client, email='manager@example.com', role='admin')
    member_headers = _auth_headers(client, email='member2@example.com')

    plan = client.post(
        '/api/v1/plans',
        headers=admin_headers,
        json={
            'name': 'Pro',
            'price_kobo': 300000,
            'duration_days': 30,
            'booking_limit_per_week': 6,
        },
    )
    plan_id = plan.get_json()['id']

    init_res = client.post('/api/v1/payments', headers=member_headers, json={'plan_id': plan_id})
    payment_ref = init_res.get_json()['paystack_reference']

    payload = {
        'event': 'charge.success',
        'data': {
            'id': 9991,
            'reference': payment_ref,
            'amount': 300000,
            'currency': 'NGN',
        },
    }

    import json

    raw = json.dumps(payload).encode('utf-8')
    signature = hmac.new(
        app.config['PAYSTACK_WEBHOOK_SECRET'].encode('utf-8'), raw, hashlib.sha512
    ).hexdigest()

    first = client.post(
        '/api/v1/payments/webhooks/paystack',
        data=raw,
        headers={'Content-Type': 'application/json', 'x-paystack-signature': signature},
    )
    assert first.status_code == 200

    second = client.post(
        '/api/v1/payments/webhooks/paystack',
        data=raw,
        headers={'Content-Type': 'application/json', 'x-paystack-signature': signature},
    )
    assert second.status_code == 200
    body = second.get_json()
    assert body['duplicate'] is True
