import pytest

from app import create_app
from app.config import TestingConfig
from app.extensions import db
from app.models import Role
from sqlalchemy import text


@pytest.fixture()
def app():
    app = create_app(TestingConfig)
    with app.app_context():
        db.session.execute(text('PRAGMA foreign_keys=ON'))
        db.create_all()
        db.session.add_all(
            [
                Role(name=name)
                for name in (
                    'visitor',
                    'member',
                    'trainer',
                    'branch_manager',
                    'finance_admin',
                    'super_admin',
                )
            ]
        )
        db.session.commit()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()
