# Architecture

Canonical architecture for SL_GYM.

Source of truth:
- ARCHITECTURE_SL_GYM.docx
- docs_source_text/ARCHITECTURE_SL_GYM.txt

Core architecture:
React/Vite -> Flask REST API (/api/v1) -> Services -> Repositories/SQLAlchemy -> MySQL 8+

Redis is used for caching, rate limiting, idempotency, queues, and background jobs.
