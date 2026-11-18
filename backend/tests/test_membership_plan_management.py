from app.extensions import db
from app.models import Branch, User


def admin_headers(client):
    client.post(
        '/api/v1/auth/register',
        json={
            'email': 'plans@example.com',
            'full_name': 'Plan Admin',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    user = User.query.filter_by(email='plans@example.com').one()
    user.role = 'super_admin'
    db.session.commit()
    login = client.post(
        '/api/v1/auth/login', json={'email': user.email, 'password': 'securepass123'}
    )
    return {'Authorization': f'Bearer {login.get_json()["access_token"]}'}


def payload(branch_id):
    return {
        'name': 'Rivers Select Plus',
        'duration_days': 90,
        'price_kobo': 4500000,
        'joining_fee_kobo': 250000,
        'booking_limit_per_week': 5,
        'guest_passes_per_month': 2,
        'freeze_enabled': True,
        'freeze_min_days': 7,
        'freeze_max_days': 30,
        'class_access': True,
        'all_day_access': False,
        'branch_scope': 'single',
        'available_branch_ids': [branch_id],
        'status': 'active',
    }


def test_plan_admin_crud_and_public_database_price(client):
    branch = Branch(
        name='Port Harcourt', city='Port Harcourt', state='Rivers', address='1 Aba Road'
    )
    db.session.add(branch)
    db.session.commit()
    headers = admin_headers(client)
    created = client.post(
        '/api/v1/admin/membership-plans', headers=headers, json=payload(branch.id)
    )
    assert created.status_code == 201
    plan = created.get_json()
    assert plan['price_kobo'] == 4500000
    assert plan['joining_fee_kobo'] == 250000
    assert plan['available_branch_ids'] == [branch.id]

    listed = client.get('/api/v1/admin/membership-plans', headers=headers)
    assert listed.get_json()['items'][0]['guest_passes_per_month'] == 2
    updated = client.patch(
        f'/api/v1/admin/membership-plans/{plan["id"]}',
        headers=headers,
        json={'price_kobo': 4750000, 'status': 'inactive'},
    )
    assert updated.status_code == 200
    assert updated.get_json()['price_kobo'] == 4750000
    assert client.get('/api/v1/public/catalog').get_json()['plans'] == []


def test_plan_branch_and_freeze_rules_are_server_validated(client):
    branch = Branch(name='Enugu', city='Enugu', state='Enugu', address='1 Independence Layout')
    db.session.add(branch)
    db.session.commit()
    headers = admin_headers(client)
    invalid_scope = payload(branch.id)
    invalid_scope['available_branch_ids'] = []
    response = client.post('/api/v1/admin/membership-plans', headers=headers, json=invalid_scope)
    assert response.status_code == 400
    assert response.get_json()['error'] == 'Single-branch plans require exactly one branch'

    invalid_freeze = payload(branch.id)
    invalid_freeze['name'] = 'Invalid Freeze'
    invalid_freeze['freeze_min_days'] = 30
    invalid_freeze['freeze_max_days'] = 7
    response = client.post('/api/v1/admin/membership-plans', headers=headers, json=invalid_freeze)
    assert response.status_code == 400
    assert (
        response.get_json()['error']
        == 'Maximum freeze days cannot be less than minimum freeze days'
    )


def test_members_cannot_access_plan_administration(client):
    client.post(
        '/api/v1/auth/register',
        json={
            'email': 'member2@example.com',
            'full_name': 'Member User',
            'password': 'securepass123',
            'terms_accepted': True,
        },
    )
    login = client.post(
        '/api/v1/auth/login', json={'email': 'member2@example.com', 'password': 'securepass123'}
    )
    headers = {'Authorization': f'Bearer {login.get_json()["access_token"]}'}
    assert client.get('/api/v1/admin/membership-plans', headers=headers).status_code == 403
