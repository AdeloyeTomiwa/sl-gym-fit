from flask import Blueprint

from app.modules.audit_logs import register_routes as register_audit_logs_routes
from app.modules.attendance import register_routes as register_attendance_routes
from app.modules.auth import register_routes as register_auth_routes
from app.modules.branches import register_routes as register_branches_routes
from app.modules.classes import register_routes as register_classes_routes
from app.modules.freezes import register_routes as register_freezes_routes
from app.modules.guest_passes import register_routes as register_guest_passes_routes
from app.modules.invoices import register_routes as register_invoices_routes
from app.modules.members import register_routes as register_members_routes
from app.modules.memberships import register_routes as register_memberships_routes
from app.modules.notifications import register_routes as register_notifications_routes
from app.modules.payments import register_routes as register_payments_routes
from app.modules.personal_training import register_routes as register_personal_training_routes
from app.modules.plans import register_routes as register_plans_routes
from app.modules.reports import register_routes as register_reports_routes
from app.modules.trainers import register_routes as register_trainers_routes
from app.modules.users import register_routes as register_users_routes


def register_domain_routes(api_v1: Blueprint) -> None:
    """Register all domain route modules on the shared /api/v1 blueprint."""
    register_auth_routes(api_v1)
    register_users_routes(api_v1)
    register_members_routes(api_v1)
    register_branches_routes(api_v1)
    register_plans_routes(api_v1)
    register_memberships_routes(api_v1)
    register_payments_routes(api_v1)
    register_invoices_routes(api_v1)
    register_classes_routes(api_v1)
    register_attendance_routes(api_v1)
    register_trainers_routes(api_v1)
    register_personal_training_routes(api_v1)
    register_guest_passes_routes(api_v1)
    register_freezes_routes(api_v1)
    register_notifications_routes(api_v1)
    register_reports_routes(api_v1)
    register_audit_logs_routes(api_v1)
