"""Migration integration tests. Set MYSQL_TEST_ADMIN_URL for disposable MySQL runs."""

import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from flask_migrate import downgrade, upgrade
from sqlalchemy import create_engine, inspect, text, CheckConstraint
from sqlalchemy.engine import make_url
from sqlalchemy.exc import DBAPIError

from app import create_app
from app.config import TestingConfig
from app.extensions import db

DIRECTORY = str(Path(__file__).resolve().parents[1] / 'migrations')
BASELINE = 'ec7fde5df5af'


@pytest.fixture(params=['sqlite', 'mysql'])
def migration_app(request, tmp_path):
    admin = None
    name = None
    if request.param == 'mysql':
        url = os.getenv('MYSQL_TEST_ADMIN_URL')
        if not url:
            pytest.skip('MYSQL_TEST_ADMIN_URL is required for live MySQL migration tests')
        admin = create_engine(url)
        name = 'sl_gym_test_' + uuid4().hex
        with admin.begin() as connection:
            connection.execute(text(f'CREATE DATABASE `{name}`'))
        database_url = make_url(url).set(database=name).render_as_string(hide_password=False)
    else:
        database_url = 'sqlite:///' + (tmp_path / 'schema.sqlite').as_posix()

    class Config(TestingConfig):
        SQLALCHEMY_DATABASE_URI = database_url

    app = create_app(Config)
    try:
        with app.app_context():
            yield app
            db.session.remove()
            db.engine.dispose()
    finally:
        if admin is not None:
            with admin.begin() as connection:
                connection.execute(text(f'DROP DATABASE `{name}`'))
            admin.dispose()


def populate_legacy():
    statements = [
        "INSERT INTO users (id,email,full_name,password_hash,role,is_active,created_at) VALUES (1,'legacy@example.com','Legacy','hash','legacy_staff',1,CURRENT_TIMESTAMP)",
        "INSERT INTO branches (id,name,city) VALUES (1,'Legacy','Lagos')",
        "INSERT INTO membership_plans (id,name,price_kobo,duration_days,booking_limit_per_week) VALUES (1,'Legacy',1000,30,3)",
        "INSERT INTO memberships (id,user_id,plan_id,status,start_date) VALUES (1,1,1,'active',CURRENT_TIMESTAMP)",
        "INSERT INTO gym_classes (id,title,trainer_name,branch_id,start_time,capacity) VALUES (1,'Legacy','Coach',1,CURRENT_TIMESTAMP,10)",
        "INSERT INTO bookings (id,user_id,class_id,status,created_at) VALUES (1,1,1,'confirmed',CURRENT_TIMESTAMP)",
        'INSERT INTO attendance (id,user_id,class_id,validated_by_user_id,checked_in_at) VALUES (1,1,1,1,CURRENT_TIMESTAMP)',
        "INSERT INTO payments (id,user_id,plan_id,amount_kobo,currency,status,paystack_reference,created_at) VALUES (1,1,1,1000,'NGN','pending','legacy-reference',CURRENT_TIMESTAMP)",
    ]
    with db.engine.begin() as connection:
        for statement in statements:
            connection.execute(text(statement))


def test_populated_upgrade_downgrade_and_constraints(migration_app):
    upgrade(directory=DIRECTORY, revision=BASELINE)
    populate_legacy()
    upgrade(directory=DIRECTORY)
    with db.engine.connect() as connection:
        assert compare_metadata(MigrationContext.configure(connection), db.metadata) == []
        assert (
            connection.execute(text('SELECT role FROM users WHERE id=1')).scalar_one()
            == 'legacy_staff'
        )
        assert (
            connection.execute(
                text("SELECT name FROM roles WHERE name='legacy_staff'")
            ).scalar_one()
            == 'legacy_staff'
        )
        assert connection.execute(text('SELECT id FROM class_bookings')).scalar_one() == 1
        assert connection.execute(text('SELECT trainer_name FROM classes')).scalar_one() == 'Coach'
        assert (
            connection.execute(text('SELECT paystack_reference FROM payments')).scalar_one()
            == 'legacy-reference'
        )
        for table in db.metadata.sorted_tables:
            expected = {c.name for c in table.constraints if isinstance(c, CheckConstraint)}
            actual = {c['name'] for c in inspect(connection).get_check_constraints(table.name)}
            assert expected <= actual, table.name
    if db.engine.dialect.name == 'mysql':
        for statement in [
            "INSERT INTO class_bookings(user_id,class_id,status,created_at) VALUES(1,1,'confirmed',CURRENT_TIMESTAMP)",
            "INSERT INTO invoices(invoice_number,user_id,amount_kobo) VALUES('BAD',999999,100)",
            'UPDATE membership_plans SET price_kobo=-1 WHERE id=1',
            "UPDATE memberships SET status='invalid' WHERE id=1",
        ]:
            with pytest.raises(DBAPIError) as error, db.engine.begin() as connection:
                connection.execute(text(statement))
            assert error.value.orig.args[0] in (1062, 1452, 3819)
    downgrade(directory=DIRECTORY, revision=BASELINE)
    with db.engine.connect() as connection:
        assert connection.execute(text('SELECT id FROM bookings')).scalar_one() == 1
        assert (
            connection.execute(text('SELECT trainer_name FROM gym_classes')).scalar_one() == 'Coach'
        )
    upgrade(directory=DIRECTORY)
    with db.engine.connect() as connection:
        assert compare_metadata(MigrationContext.configure(connection), db.metadata) == []


def test_preflight_rejects_duplicates_before_schema_changes(migration_app):
    upgrade(directory=DIRECTORY, revision=BASELINE)
    populate_legacy()
    with db.engine.begin() as connection:
        connection.execute(
            text(
                "INSERT INTO bookings(user_id,class_id,status,created_at) VALUES(1,1,'cancelled',CURRENT_TIMESTAMP)"
            )
        )
    with pytest.raises(SystemExit) as error:
        upgrade(directory=DIRECTORY)
    assert error.value.code == 1
    assert 'gym_classes' in inspect(db.engine).get_table_names()
    assert 'roles' not in inspect(db.engine).get_table_names()
    with db.engine.connect() as connection:
        assert connection.execute(text('SELECT COUNT(*) FROM bookings')).scalar_one() == 2


def test_downgrade_refuses_to_discard_new_attributes(migration_app):
    upgrade(directory=DIRECTORY, revision=BASELINE)
    populate_legacy()
    upgrade(directory=DIRECTORY)
    with db.engine.begin() as connection:
        connection.execute(text("UPDATE branches SET address='Preserve this address' WHERE id=1"))
    with pytest.raises(SystemExit) as error:
        downgrade(directory=DIRECTORY, revision=BASELINE)
    assert error.value.code == 1
    with db.engine.connect() as connection:
        assert (
            connection.execute(text('SELECT address FROM branches WHERE id=1')).scalar_one()
            == 'Preserve this address'
        )
        assert MigrationContext.configure(connection).get_current_revision() == '68f28508e264'


def test_authentication_on_migrated_database(migration_app):
    from app.models import AuthSession
    from app.services.session_service import issue_reset

    upgrade(directory=DIRECTORY)
    client = migration_app.test_client()
    credentials = {'email': 'migration-auth@example.com', 'password': 'securepass123'}
    assert (
        client.post(
            '/api/v1/auth/register',
            json={**credentials, 'full_name': 'Migration User', 'terms_accepted': True},
        ).status_code
        == 201
    )
    assert client.post('/api/v1/auth/login', json=credentials).status_code == 200
    assert client.get('/api/v1/auth/me').json['user']['role'] == 'member'
    csrf = client.get_cookie('csrf_access_token').value
    assert client.post('/api/v1/auth/logout', headers={'X-CSRF-TOKEN': csrf}).status_code == 200
    assert client.get('/api/v1/auth/me').status_code == 401
    token = issue_reset(credentials['email'])
    assert (
        client.post(
            '/api/v1/auth/reset-password', json={'token': token, 'password': 'replacement123'}
        ).status_code
        == 200
    )
    assert (
        client.post(
            '/api/v1/auth/login', json={**credentials, 'password': 'replacement123'}
        ).status_code
        == 200
    )
    assert AuthSession.query.count() == 2
    # Rollback must refuse to discard real authentication records.
    with pytest.raises(SystemExit) as error:
        downgrade(directory=DIRECTORY, revision='68f28508e264')
    assert error.value.code == 1
    assert AuthSession.query.count() == 2
