from pathlib import Path

from app.config import database_uri_from_environment


def _getenv(values):
    return lambda name, default=None: values.get(name, default)


def test_database_url_has_precedence_over_legacy_and_mysql_parts():
    uri = database_uri_from_environment(
        _getenv(
            {
                'DATABASE_URL': 'mysql+pymysql://primary/database',
                'SQLALCHEMY_DATABASE_URI': 'mysql+pymysql://legacy/database',
                'MYSQL_HOST': 'ignored',
            }
        )
    )
    assert uri == 'mysql+pymysql://primary/database'


def test_mysql_parts_build_an_encoded_database_url():
    uri = database_uri_from_environment(
        _getenv(
            {
                'MYSQL_HOST': 'mysql',
                'MYSQL_PORT': '3307',
                'MYSQL_DATABASE': 'sl_gym',
                'MYSQL_USER': 'gym user',
                'MYSQL_PASSWORD': 'safe@local/password',
            }
        )
    )
    assert uri == 'mysql+pymysql://gym+user:safe%40local%2Fpassword@mysql:3307/sl_gym'


def test_frontend_environment_files_only_use_vite_prefixes():
    root = Path(__file__).resolve().parents[2]
    for path in (root / 'frontend' / '.env', root / 'frontend' / '.env.example'):
        names = [
            line.split('=', 1)[0].strip()
            for line in path.read_text(encoding='utf-8').splitlines()
            if line.strip() and not line.lstrip().startswith('#') and '=' in line
        ]
        assert names
        assert all(name.startswith('VITE_') for name in names)
        assert not any('SECRET' in name or 'PASSWORD' in name for name in names)
