# Modules

This backend is organized as a modular monolith.

Domains:
- auth
- users
- members
- branches
- plans
- memberships
- payments
- invoices
- classes
- attendance
- trainers
- personal_training
- guest_passes
- freezes
- notifications
- reports
- audit_logs

Each domain package should keep this separation:
- routes/controllers: thin request/response handlers
- services: business rules and workflows
- repositories: SQLAlchemy persistence access
- models: domain model definitions
- schemas/serializers: payload validation and serialization

Current runtime routes are still centralized in app/api/v1.py and are being migrated incrementally.
