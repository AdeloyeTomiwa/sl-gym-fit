"""Verify configured live MySQL/Redis without changing application records.

Run after applying migrations: python backend/verify_infrastructure.py
Only namespaced, expiring Redis probe keys are created and then removed.
"""

from pathlib import Path
from uuid import uuid4

from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy import inspect, text

from app import create_app, extensions
from app.extensions import db, migrate
from app.services.redis_service import cache_get, cache_set, check_rate_limit


def verify():
    app = create_app()
    with app.app_context():
        assert db.engine.dialect.name == 'mysql', 'Live verification requires MySQL'
        with db.engine.connect() as connection:
            assert connection.execute(text('SELECT 1')).scalar_one() == 1
            tables = set(inspect(connection).get_table_names())
            assert tables == set(db.metadata.tables) | {'alembic_version'}, tables
            context = MigrationContext.configure(connection)
            config = migrate.get_config(directory=str(Path(__file__).parent / 'migrations'))
            expected = ScriptDirectory.from_config(config).get_current_head()
            assert context.get_current_revision() == expected, 'Migration is not at head'
            differences = compare_metadata(context, db.metadata)
            assert not differences, differences
            print(
                f'MySQL: SELECT 1, {len(db.metadata.tables)} model tables, schema match, revision {expected}: PASS'
            )

        client = extensions.redis_client
        assert client is not None and client.ping(), 'Redis connection/PING failed'
        probe = 'slgym-verification-' + uuid4().hex
        try:
            assert cache_set(probe, {'verified': True}, ttl_seconds=60)
            assert cache_get(probe) == {'verified': True}
            assert 0 < client.ttl(probe) <= 60
            # Retry only if a window boundary occurs between calls.
            for attempt in range(3):
                subject = f'{probe}-{attempt}'
                first = check_rate_limit('verification', subject, 1, 60)
                second = check_rate_limit('verification', subject, 1, 60)
                if first == (True, 1) and second == (False, 2):
                    break
            else:
                raise AssertionError('Rate limiting did not reject the second request')
            print('Redis: PING, cache round trip/TTL, rate-limit allow/reject: PASS')
        finally:
            client.delete(probe)
            for key in client.scan_iter(match=f'ratelimit:verification:{probe}-*'):
                client.delete(key)
        assert app.test_client().get('/api/v1/health').status_code == 200
        print('Flask health with live infrastructure: PASS')


if __name__ == '__main__':
    verify()
