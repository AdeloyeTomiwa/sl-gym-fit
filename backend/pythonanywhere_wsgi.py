"""PythonAnywhere WSGI entry point serving the API and compiled React application.

PythonAnywhere's own WSGI file (/var/www/<user>_pythonanywhere_com_wsgi.py)
should add this backend directory to sys.path and import ``application`` here.
"""

import os
from pathlib import Path

from app import create_app
from app.config import ProductionConfig

BACKEND_DIR = Path(__file__).resolve().parent


class PythonAnywhereConfig(ProductionConfig):
    FRONTEND_DIST_DIR = os.getenv(
        'FRONTEND_DIST_DIR', str(BACKEND_DIR.parent / 'frontend' / 'dist')
    )
    # PythonAnywhere offers no Redis service; MySQL/SQLite stay authoritative
    # and authentication throttling is stored in the database.
    READINESS_REQUIRE_REDIS = (
        os.getenv('READINESS_REQUIRE_REDIS', 'false').lower() == 'true'
    )
    TRUST_PROXY_HEADERS = True


app = create_app(PythonAnywhereConfig)
application = app
