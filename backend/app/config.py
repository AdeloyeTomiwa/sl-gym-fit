import os
import secrets
from datetime import timedelta
from pathlib import Path
from urllib.parse import quote_plus

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / '.env', override=False)


def database_uri_from_environment(getenv=os.getenv):
    """Resolve a direct URL first, then optional MYSQL_* connection parts."""
    direct = getenv('DATABASE_URL') or getenv('SQLALCHEMY_DATABASE_URI')
    if direct:
        return direct
    host = getenv('MYSQL_HOST')
    if not host:
        return 'sqlite:///sl_gym.db'
    port = getenv('MYSQL_PORT', '3306')
    database = getenv('MYSQL_DATABASE', 'sl_gym')
    user = quote_plus(getenv('MYSQL_USER', ''))
    password = quote_plus(getenv('MYSQL_PASSWORD', ''))
    return f'mysql+pymysql://{user}:{password}@{host}:{port}/{database}'


class Config:
    APP_ENV = os.getenv('APP_ENV', 'development').lower()
    JWT_TOKEN_LOCATION = ['headers', 'cookies']
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=30)
    JWT_COOKIE_SECURE = os.getenv('JWT_COOKIE_SECURE', 'false').lower() == 'true'
    JWT_COOKIE_HTTPONLY = True
    JWT_COOKIE_SAMESITE = 'Lax'
    JWT_COOKIE_CSRF_PROTECT = True
    JWT_SESSION_COOKIE = True
    MAX_CONTENT_LENGTH = int(os.getenv('MAX_CONTENT_LENGTH', str(1024 * 1024)))
    PROFILE_IMAGE_UPLOAD_DIR = os.getenv(
        'PROFILE_IMAGE_UPLOAD_DIR',
        str(Path(__file__).resolve().parents[1] / 'instance' / 'profile-images'),
    )
    FRONTEND_DIST_DIR = os.getenv('FRONTEND_DIST_DIR', '')
    TRUST_PROXY_HEADERS = os.getenv('TRUST_PROXY_HEADERS', 'false').lower() == 'true'
    SECURITY_STRICT_MODE = os.getenv('SECURITY_STRICT_MODE', 'false').lower() == 'true'
    MISSING_SECURITY_SECRETS = not (os.getenv('SECRET_KEY') and os.getenv('JWT_SECRET_KEY'))
    SECRET_KEY = os.getenv('SECRET_KEY') or secrets.token_urlsafe(48)
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY') or secrets.token_urlsafe(48)
    SQLALCHEMY_DATABASE_URI = database_uri_from_environment()
    # Single-server demo hosting only (e.g. PythonAnywhere free plan). Requires an
    # absolute sqlite:////path URL; MySQL remains the production default.
    ALLOW_SQLITE_IN_PRODUCTION = (
        os.getenv('ALLOW_SQLITE_IN_PRODUCTION', 'false').lower() == 'true'
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_pre_ping': True,
        'pool_recycle': 1800,
    }
    REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')
    CACHE_TTL_SECONDS = int(os.getenv('CACHE_TTL_SECONDS', '60'))
    RATE_LIMIT_WINDOW_SECONDS = int(os.getenv('RATE_LIMIT_WINDOW_SECONDS', '60'))
    RATE_LIMIT_MAX_REQUESTS = int(os.getenv('RATE_LIMIT_MAX_REQUESTS', '100'))
    ATTENDANCE_COOLDOWN_MINUTES = int(os.getenv('ATTENDANCE_COOLDOWN_MINUTES', '60'))
    PAYSTACK_ALLOW_MOCK = os.getenv('PAYSTACK_ALLOW_MOCK', 'false').lower() == 'true'
    PAYSTACK_MODE = os.getenv('PAYSTACK_MODE', 'test').lower()
    PAYSTACK_SECRET_KEY = os.getenv('PAYSTACK_SECRET_KEY', '')
    PAYSTACK_PUBLIC_KEY = os.getenv('PAYSTACK_PUBLIC_KEY', '')
    PAYSTACK_WEBHOOK_SECRET = os.getenv('PAYSTACK_WEBHOOK_SECRET', '')
    PAYSTACK_TEST_CHANNELS = [
        channel.strip()
        for channel in os.getenv('PAYSTACK_TEST_CHANNELS', 'card').split(',')
        if channel.strip()
    ]
    PAYSTACK_CALLBACK_URL = os.getenv(
        'PAYSTACK_CALLBACK_URL', 'http://localhost:5173/payment/verify'
    )
    SECURITY_ALERT_EMAIL = os.getenv('SECURITY_ALERT_EMAIL', '')
    SMTP_HOST = os.getenv('SMTP_HOST', 'smtp.gmail.com')
    SMTP_PORT = int(os.getenv('SMTP_PORT', '587'))
    SMTP_USERNAME = os.getenv('SMTP_USERNAME', '')
    SMTP_PASSWORD = os.getenv('SMTP_PASSWORD', '')
    SMTP_SENDER = os.getenv('SMTP_SENDER', '')
    PUBLIC_SITE_URL = os.getenv('PUBLIC_SITE_URL', 'http://localhost:5173').rstrip('/')
    READINESS_REQUIRE_REDIS = os.getenv('READINESS_REQUIRE_REDIS', 'false').lower() == 'true'


class ProductionConfig(Config):
    APP_ENV = 'production'
    SECURITY_STRICT_MODE = True
    JWT_COOKIE_SECURE = True
    READINESS_REQUIRE_REDIS = True
    PREFERRED_URL_SCHEME = 'https'


class TestingConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    PAYSTACK_ALLOW_MOCK = True
    PAYSTACK_MODE = 'test'
    SECURITY_ALERT_EMAIL = ''
    JWT_SECRET_KEY = 'testing-jwt-secret-key-change-me-32-bytes-min'
    SECRET_KEY = 'testing-session-secret-key-change-me-32-bytes-min'
