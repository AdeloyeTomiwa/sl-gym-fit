from datetime import datetime, timedelta, timezone

from app.extensions import db
from app.models import Branch, GymClass, MembershipPlan, Trainer, User


def seed_catalog():
    branch = Branch(name='Public Gym', city='Lagos', address='1 Test Street', facilities=['Studio'])
    hidden_branch = Branch(name='Hidden Gym', city='Lagos', status='inactive')
    plan = MembershipPlan(
        name='Public Plan', price_kobo=100000, duration_days=30, booking_limit_per_week=2
    )
    hidden_plan = MembershipPlan(
        name='Hidden Plan',
        price_kobo=10,
        duration_days=1,
        booking_limit_per_week=0,
        status='inactive',
    )
    plan.branches.append(branch)
    user = User(
        email='coach@example.com', full_name='Coach Example', password_hash='unused', role='trainer'
    )
    db.session.add_all([branch, hidden_branch, plan, hidden_plan, user])
    db.session.flush()
    trainer = Trainer(user_id=user.id, branch_id=branch.id, specialties=['Strength'])
    public_class = GymClass(
        title='Public Class',
        trainer_name='Coach Example',
        branch_id=branch.id,
        start_time=datetime.now(timezone.utc) + timedelta(days=1),
        capacity=10,
    )
    cancelled = GymClass(
        title='Cancelled Class',
        trainer_name='Coach Example',
        branch_id=branch.id,
        start_time=datetime.now(timezone.utc) + timedelta(days=2),
        capacity=10,
        status='cancelled',
    )
    db.session.add_all([trainer, public_class, cancelled])
    db.session.commit()
    return branch, plan


def test_public_catalog_returns_only_active_records_without_auth(client):
    branch, plan = seed_catalog()
    response = client.get('/api/v1/public/catalog')
    assert response.status_code == 200
    body = response.get_json()
    assert [item['id'] for item in body['branches']] == [branch.id]
    assert [item['id'] for item in body['plans']] == [plan.id]
    assert [item['title'] for item in body['classes']] == ['Public Class']
    assert body['trainers'][0]['name'] == 'Coach Example'
    assert body['plans'][0]['branch_ids'] == [branch.id]


def test_public_branch_detail_and_missing_branch(client):
    branch, _ = seed_catalog()
    response = client.get(f'/api/v1/public/branches/{branch.id}')
    assert response.status_code == 200
    assert response.get_json()['classes'][0]['branch_name'] == 'Public Gym'
    assert client.get('/api/v1/public/branches/999999').status_code == 404


def test_payment_initialization_rejects_inactive_plan(client):
    seed_catalog()
    client.post(
        '/api/v1/auth/register',
        json={
            'email': 'buyer@example.com',
            'full_name': 'Buyer User',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    login = client.post(
        '/api/v1/auth/login', json={'email': 'buyer@example.com', 'password': 'securepass123'}
    )
    hidden = MembershipPlan.query.filter_by(name='Hidden Plan').one()
    response = client.post(
        '/api/v1/payments/initialize',
        headers={'Authorization': 'Bearer ' + login.get_json()['access_token']},
        json={'plan_id': hidden.id},
    )
    assert response.status_code == 400
    assert response.get_json()['error'] == 'Membership plan not found'


def test_purchase_total_includes_server_side_joining_fee(client, monkeypatch):
    _, plan = seed_catalog()
    plan.joining_fee_kobo = 25000
    db.session.commit()
    client.post(
        '/api/v1/auth/register',
        json={
            'email': 'fee@example.com',
            'full_name': 'Fee Buyer',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    login = client.post(
        '/api/v1/auth/login', json={'email': 'fee@example.com', 'password': 'securepass123'}
    )
    captured = {}

    def initialize(_self, email, amount_kobo, metadata):
        captured.update(email=email, amount_kobo=amount_kobo, metadata=metadata)
        return {
            'reference': 'fee-reference',
            'access_code': 'code',
            'authorization_url': 'https://checkout.example',
        }

    monkeypatch.setattr(
        'app.services.paystack_service.PaystackClient.initialize_transaction', initialize
    )
    response = client.post(
        '/api/v1/payments/initialize',
        headers={'Authorization': 'Bearer ' + login.get_json()['access_token']},
        json={'plan_id': plan.id, 'amount_kobo': 1},
    )
    assert response.status_code == 201
    assert response.get_json()['amount_kobo'] == 125000
    assert captured['amount_kobo'] == 125000
