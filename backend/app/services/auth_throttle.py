import hashlib
import time
from datetime import timedelta

from sqlalchemy import delete, update
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import AuthThrottle
from app.services.session_service import now


def allow_attempt(scope, address, limit=10):
    # Database-backed fixed windows work without Redis and across Flask workers.
    key = hashlib.sha256(f'{scope}:{address}:{int(time.time() // 300)}'.encode()).hexdigest()
    db.session.execute(delete(AuthThrottle).where(AuthThrottle.expires_at < now()))
    result = db.session.execute(
        update(AuthThrottle)
        .where(AuthThrottle.key == key)
        .values(attempts=AuthThrottle.attempts + 1)
    )
    if result.rowcount == 0:
        try:
            with db.session.begin_nested():
                db.session.add(
                    AuthThrottle(key=key, attempts=1, expires_at=now() + timedelta(minutes=5))
                )
                db.session.flush()
        except IntegrityError:
            db.session.execute(
                update(AuthThrottle)
                .where(AuthThrottle.key == key)
                .values(attempts=AuthThrottle.attempts + 1)
            )
    db.session.commit()
    return db.session.get(AuthThrottle, key).attempts <= limit
