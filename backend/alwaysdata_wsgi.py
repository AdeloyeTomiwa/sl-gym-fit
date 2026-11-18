"""Alwaysdata WSGI entry point serving the API and compiled React application."""

import os
from pathlib import Path

from app import create_app
from app.config import ProductionConfig


class AlwaysdataConfig(ProductionConfig):
    FRONTEND_DIST_DIR = os.getenv(
        'FRONTEND_DIST_DIR',
        str(Path(__file__).resolve().parents[1] / 'frontend' / 'dist'),
    )
    # Alwaysdata Services (needed for hosted Redis) require a paid plan. The
    # application remains usable without Redis because auth throttling and
    # authoritative state are stored in MySQL.
    READINESS_REQUIRE_REDIS = (
        os.getenv('READINESS_REQUIRE_REDIS', 'false').lower() == 'true'
    )


app = create_app(AlwaysdataConfig)
# uWSGI's default file loader expects a callable named ``application``.
application = app
