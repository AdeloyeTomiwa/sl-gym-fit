from __future__ import annotations

import json
import time

from app import extensions


def cache_set(key: str, value: dict, ttl_seconds: int = 60) -> bool:
    if extensions.redis_client is None:
        return False
    extensions.redis_client.setex(key, ttl_seconds, json.dumps(value))
    return True


def cache_get(key: str) -> dict | None:
    if extensions.redis_client is None:
        return None
    raw = extensions.redis_client.get(key)
    if raw is None:
        return None
    return json.loads(raw)


def check_rate_limit(scope: str, subject: str, limit: int, window_seconds: int) -> tuple[bool, int]:
    if extensions.redis_client is None:
        return True, 0

    bucket = int(time.time() // window_seconds)
    key = f'ratelimit:{scope}:{subject}:{bucket}'
    current = extensions.redis_client.incr(key)
    if current == 1:
        extensions.redis_client.expire(key, window_seconds)

    if current > limit:
        return False, int(current)
    return True, int(current)
