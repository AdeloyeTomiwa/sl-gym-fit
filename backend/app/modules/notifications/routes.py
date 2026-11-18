from flask import Blueprint

bp = Blueprint('notifications', __name__)


def register_routes(api_v1: Blueprint) -> None:
    """Register notifications routes on the shared v1 API blueprint."""
    # Route handlers for this domain should be added here and kept thin.
    # Business logic must live in services.py.
    return None
