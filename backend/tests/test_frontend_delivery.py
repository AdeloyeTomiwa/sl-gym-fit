from pathlib import Path

from app import create_app
from app.config import TestingConfig


def build_spa(tmp_path: Path):
    dist = tmp_path / 'dist'
    assets = dist / 'assets'
    assets.mkdir(parents=True)
    (dist / 'index.html').write_text(
        '<!doctype html><html><body><div id="root"></div></body></html>',
        encoding='utf-8',
    )
    (assets / 'app.js').write_text('console.log("ready")', encoding='utf-8')
    return dist


def test_configured_frontend_serves_spa_routes_and_assets(tmp_path):
    class FrontendTestingConfig(TestingConfig):
        FRONTEND_DIST_DIR = str(build_spa(tmp_path))

    app = create_app(FrontendTestingConfig)
    client = app.test_client()

    root = client.get('/')
    deep_link = client.get('/privacy')
    asset = client.get('/assets/app.js')

    assert root.status_code == 200
    assert deep_link.status_code == 200
    assert b'<div id="root"></div>' in deep_link.data
    assert asset.status_code == 200
    assert asset.mimetype in {'application/javascript', 'text/javascript'}
    assert "default-src 'self'" in deep_link.headers['Content-Security-Policy']
    assert 'https://www.googletagmanager.com' in deep_link.headers['Content-Security-Policy']
    assert 'https://www.google-analytics.com' in deep_link.headers['Content-Security-Policy']


def test_spa_delivery_does_not_hide_missing_api_or_asset_paths(tmp_path):
    class FrontendTestingConfig(TestingConfig):
        FRONTEND_DIST_DIR = str(build_spa(tmp_path))

    app = create_app(FrontendTestingConfig)
    client = app.test_client()

    missing_api = client.get('/api/v1/does-not-exist')
    missing_asset = client.get('/assets/missing.js')

    assert missing_api.status_code == 404
    assert missing_api.is_json
    assert missing_asset.status_code == 404
