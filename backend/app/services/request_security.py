from flask import current_app, request


def client_ip() -> str:
    """Return a proxy address only when the deployment explicitly trusts its proxy."""
    if current_app.config.get('TRUST_PROXY_HEADERS', False):
        forwarded = request.headers.get('X-Forwarded-For', '').split(',')[0].strip()
        if forwarded:
            return forwarded[:45]
    return (request.remote_addr or 'unknown')[:45]
