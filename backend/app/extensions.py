from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from redis import Redis


db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
redis_client: Redis | None = None


def init_redis(redis_url: str) -> Redis | None:
    global redis_client
    try:
        redis_client = Redis.from_url(
            redis_url, decode_responses=True, socket_connect_timeout=1, socket_timeout=1
        )
        redis_client.ping()
    except Exception:
        redis_client = None
    return redis_client
