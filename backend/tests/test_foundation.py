from pathlib import Path
from unittest.mock import Mock

from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from flask_migrate import downgrade, upgrade
from sqlalchemy import inspect

from app import create_app, extensions
from app.config import TestingConfig
from app.extensions import db


def test_migration_round_trip_matches_models(tmp_path):
    class MigrationConfig(TestingConfig):
        SQLALCHEMY_DATABASE_URI = 'sqlite:///' + (tmp_path / 'migration.sqlite').as_posix()

    app = create_app(MigrationConfig)
    directory = str(Path(__file__).resolve().parents[1] / 'migrations')
    with app.app_context():
        upgrade(directory=directory)
        assert set(inspect(db.engine).get_table_names()) == set(db.metadata.tables) | {
            'alembic_version'
        }
        with db.engine.connect() as connection:
            assert compare_metadata(MigrationContext.configure(connection), db.metadata) == []
        downgrade(directory=directory, revision='base')
        assert set(inspect(db.engine).get_table_names()) == {'alembic_version'}
        upgrade(directory=directory)
        assert set(inspect(db.engine).get_table_names()) == set(db.metadata.tables) | {
            'alembic_version'
        }
        db.engine.dispose()


def test_health_available_without_redis(monkeypatch):
    factory = Mock(side_effect=ConnectionError('Redis unavailable'))
    monkeypatch.setattr(extensions.Redis, 'from_url', factory)
    app = create_app(TestingConfig)
    assert extensions.redis_client is None
    assert app.test_client().get('/api/v1/health').get_json()['status'] == 'ok'


def test_redis_services_use_initialized_connection(monkeypatch):
    from app.services.redis_service import cache_get, cache_set, check_rate_limit

    connection = Mock()
    connection.get.return_value = '{"active": true}'
    connection.incr.return_value = 1
    monkeypatch.setattr(extensions, 'redis_client', None)
    monkeypatch.setattr(extensions.Redis, 'from_url', Mock(return_value=connection))
    extensions.init_redis('redis://localhost:6379/0')
    assert cache_set('foundation', {'active': True}) is True
    assert cache_get('foundation') == {'active': True}
    assert check_rate_limit('test', 'user', 1, 60) == (True, 1)
    connection.incr.return_value = 2
    assert check_rate_limit('test', 'user', 1, 60) == (False, 2)
