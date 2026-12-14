from datetime import date, datetime, timezone

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import current_user, get_jwt_identity, jwt_required
from sqlalchemy import text

from app import extensions
from app.extensions import db
from app.modules import register_domain_routes
from app.schemas import (
    AttendanceSchema,
    AnnouncementSchema,
    AdminUserUpdateSchema,
    StaffCreateSchema,
    AttendanceReportQuerySchema,
    BookingSchema,
    BranchUpdateSchema,
    BranchWriteSchema,
    ClassCreateSchema,
    ClassUpdateSchema,
    InvoiceDumpSchema,
    MembershipCreateSchema,
    MembershipActionSchema,
    MemberProfileSchema,
    MembershipPlanCreateSchema,
    MembershipPlanUpdateSchema,
    MembershipDumpSchema,
    NotificationCreateSchema,
    NotificationDumpSchema,
    PaymentDumpSchema,
    PaymentInitializeSchema,
    PaymentReceiptDumpSchema,
    WebhookSchema,
    FreezeRequestCreateSchema,
    FreezeReviewSchema,
    GymCheckInSchema,
    ManualCheckInSchema,
    load_or_400,
)
from app.services.attendance_service import (
    attendance_report,
    branch_daily_attendance,
    check_out,
    gym_check_in,
    member_attendance_history,
    serialize_attendance,
    validate_and_check_in,
)
from app.services.audit_service import audit_log_page, log_action
from app.services.admin_user_service import serialize_user_access, update_user_access
from app.services.staff_service import create_staff, list_staff, serialize_staff
from app.services.authorization import role_required, require_branch, require_payment_access
from app.services.booking_service import (
    booking_history,
    cancel_booking,
    create_booking,
    create_scheduled_class,
    list_class_schedule,
    list_managed_classes as list_managed_class_records,
    serialize_class,
    update_scheduled_class,
)
from app.services.catalog_service import (
    create_branch as create_branch_record,
    create_membership as create_membership_record,
    create_membership_plan as create_plan_record,
    list_managed_branches,
    list_managed_membership_plans,
    serialize_branch,
    serialize_membership_plan,
    update_membership_plan,
    update_branch as update_branch_record,
)
from app.services.notification_service import (
    announce,
    delete_all_notifications,
    delete_notification,
    list_notifications,
    mark_all_notifications_read,
    mark_notification_read,
    queue_notification,
)
from app.services.jobs_service import schedule_announcement
from app.services.member_service import member_dashboard, save_member_profile
from app.services.membership_management_service import (
    initialize_membership_action,
    membership_account,
    pending_freezes,
    request_freeze,
    review_freeze,
    serialize_freeze,
)
from app.services.payment_service import (
    get_invoice_for_reference,
    get_receipt_for_reference,
    initialize_payment,
    verify_payment,
)
from app.services.paystack_service import is_valid_paystack_signature
from app.services.finance_service import finance_payment_detail, finance_payments, refund_payment
from app.services.reporting_service import platform_overview, report_dataset
from app.services.public_catalog_service import public_branch, public_catalog
from app.services.webhook_service import handle_paystack_event

api_v1 = Blueprint('api_v1', __name__, url_prefix='/api/v1')

# Modular-monolith hook: each domain registers thin handlers into /api/v1.
register_domain_routes(api_v1)


@api_v1.get('/health')
def health():
    return {'status': 'ok', 'version': 'v1'}


@api_v1.get('/ready')
def ready():
    checks = {'database': 'ok', 'redis': 'ok'}
    try:
        db.session.execute(text('SELECT 1'))
    except Exception:
        db.session.rollback()
        checks['database'] = 'unavailable'
    if extensions.redis_client is None:
        checks['redis'] = 'unavailable'
    else:
        try:
            extensions.redis_client.ping()
        except Exception:
            checks['redis'] = 'unavailable'
    required_failed = checks['database'] != 'ok' or (
        current_app.config.get('READINESS_REQUIRE_REDIS', False) and checks['redis'] != 'ok'
    )
    payload = {'status': 'not_ready' if required_failed else 'ready', 'checks': checks}
    if required_failed:
        payload.update(error='Required infrastructure is unavailable', code='service_unavailable')
    return payload, 503 if required_failed else 200


@api_v1.get('/public/catalog')
def get_public_catalog():
    response = jsonify(public_catalog())
    response.cache_control.public = True
    response.cache_control.max_age = 60
    response.add_etag()
    return response.make_conditional(request)


@api_v1.get('/public/branches/<int:branch_id>')
@api_v1.get('/branches/<int:branch_id>')
def get_public_branch(branch_id: int):
    branch = public_branch(branch_id)
    if branch is None:
        return {'error': 'Branch not found'}, 404
    response = jsonify(branch)
    response.cache_control.public = True
    response.cache_control.max_age = 60
    response.add_etag()
    return response.make_conditional(request)


@api_v1.get('/admin/branches')
@api_v1.get('/branches')
@role_required('super_admin', 'branch_manager')
def admin_list_branches():
    return {'items': list_managed_branches(current_user)}


@api_v1.post('/admin/branches')
@api_v1.post('/branches')
@role_required('super_admin')
def create_branch():
    payload, error = load_or_400(BranchWriteSchema(), request.get_json() or {})
    if error:
        return error
    try:
        branch = create_branch_record(**payload)
    except ValueError as exc:
        return {'error': str(exc)}, 400

    actor_id = int(get_jwt_identity())
    log_action('branch.created', 'branch', str(branch.id), actor_user_id=actor_id)
    return serialize_branch(branch), 201


@api_v1.patch('/admin/branches/<int:branch_id>')
@api_v1.patch('/branches/<int:branch_id>')
@role_required('super_admin', 'branch_manager')
def update_branch(branch_id: int):
    payload, error = load_or_400(BranchUpdateSchema(), request.get_json() or {})
    if error:
        return error
    if not payload:
        return {'error': 'At least one field is required'}, 400
    try:
        branch = update_branch_record(branch_id, payload, current_user)
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except PermissionError as exc:
        return {'error': str(exc)}, 403
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action('branch.updated', 'branch', str(branch.id), actor_user_id=current_user.id)
    return serialize_branch(branch)


@api_v1.get('/classes')
@jwt_required()
def list_classes():
    if current_user.role in ('super_admin', 'branch_manager'):
        branch_id = (
            current_user.managed_branch_id if current_user.role == 'branch_manager' else None
        )
        return {'items': list_managed_class_records(branch_id)}
    return {'items': list_class_schedule(current_user.id)}


@api_v1.post('/classes')
@role_required('super_admin', 'branch_manager')
def create_class():
    payload, error = load_or_400(ClassCreateSchema(), request.get_json() or {})
    if error:
        return error

    require_branch(payload['branch_id'])
    try:
        gym_class = create_scheduled_class(payload)
    except ValueError as exc:
        return {'error': str(exc)}, 400

    actor_id = int(get_jwt_identity())
    log_action('class.created', 'class', str(gym_class.id), actor_user_id=actor_id)
    return serialize_class(gym_class), 201


@api_v1.patch('/classes/<int:class_id>')
@role_required('super_admin', 'branch_manager')
def edit_class(class_id: int):
    from app.repositories.class_repository import get_class_by_id

    existing = get_class_by_id(class_id)
    if existing is None:
        return {'error': 'Class not found'}, 404
    require_branch(existing.branch_id)
    payload, error = load_or_400(ClassUpdateSchema(), request.get_json() or {})
    if error:
        return error
    if not payload:
        return {'error': 'At least one field is required'}, 400
    if 'branch_id' in payload:
        require_branch(payload['branch_id'])
    try:
        gym_class = update_scheduled_class(class_id, payload)
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action('class.updated', 'class', str(gym_class.id), actor_user_id=current_user.id)
    return serialize_class(gym_class)


@api_v1.post('/classes/book')
@api_v1.post('/classes/<int:class_id>/bookings')
@role_required('member')
def book_class(class_id: int | None = None):
    request_payload = request.get_json() or {}
    if class_id is not None:
        request_payload = {**request_payload, 'class_id': class_id}
    payload, error = load_or_400(BookingSchema(), request_payload)
    if error:
        return error

    user_id = int(get_jwt_identity())
    try:
        booking = create_booking(user_id=user_id, class_id=payload['class_id'])
    except ValueError as exc:
        return {'error': str(exc)}, 400

    log_action('class.booked', 'booking', str(booking.id), actor_user_id=user_id)
    return {'id': booking.id, 'status': booking.status}, 201


@api_v1.delete('/classes/<int:class_id>/booking')
@api_v1.delete('/classes/<int:class_id>/bookings/me')
@role_required('member')
def cancel_class_booking(class_id: int):
    try:
        booking, promoted = cancel_booking(current_user.id, class_id)
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action('class.booking_cancelled', 'booking', str(booking.id), current_user.id)
    return {
        'id': booking.id,
        'status': booking.status,
        'promoted_booking_id': promoted.id if promoted else None,
    }


@api_v1.get('/classes/bookings/me')
@role_required('member')
def my_class_bookings():
    return {'items': booking_history(current_user.id)}


@api_v1.post('/attendance/class-check-in')
@role_required('super_admin', 'branch_manager')
def check_in_class_attendance():
    payload, error = load_or_400(AttendanceSchema(), request.get_json() or {})
    if error:
        return error

    from app.models import GymClass
    from app.extensions import db

    gym_class = db.session.get(GymClass, payload['class_id'])
    if not gym_class:
        return {'error': 'Class not found'}, 404
    require_branch(gym_class.branch_id)
    validator_user_id = int(get_jwt_identity())
    try:
        attendance = validate_and_check_in(
            user_id=payload['user_id'],
            class_id=payload['class_id'],
            validator_user_id=validator_user_id,
        )
    except ValueError as exc:
        return {'error': str(exc)}, 400

    log_action(
        'attendance.checked_in', 'attendance', str(attendance.id), actor_user_id=validator_user_id
    )
    return {'id': attendance.id, 'checked_in_at': attendance.checked_in_at.isoformat()}, 201


@api_v1.post('/attendance/check-in')
@role_required('member')
def member_gym_check_in():
    payload, error = load_or_400(GymCheckInSchema(), request.get_json() or {})
    if error:
        return error
    try:
        attendance = gym_check_in(
            current_user.id, payload['branch_id'], current_user.id, method='qr'
        )
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action('attendance.member_checked_in', 'attendance', str(attendance.id), current_user.id)
    return serialize_attendance(attendance), 201


@api_v1.post('/admin/attendance/check-in')
@api_v1.post('/attendance/manual-check-in')
@role_required('super_admin', 'branch_manager')
def manual_gym_check_in():
    payload, error = load_or_400(ManualCheckInSchema(), request.get_json() or {})
    if error:
        return error
    require_branch(payload['branch_id'])
    try:
        attendance = gym_check_in(
            payload['user_id'], payload['branch_id'], current_user.id, method='staff'
        )
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action('attendance.manual_checked_in', 'attendance', str(attendance.id), current_user.id)
    return serialize_attendance(attendance), 201


@api_v1.post('/attendance/<int:attendance_id>/check-out')
@role_required('member', 'super_admin', 'branch_manager')
def attendance_check_out(attendance_id: int):
    managed_branch_id = (
        current_user.managed_branch_id if current_user.role == 'branch_manager' else None
    )
    try:
        attendance = check_out(attendance_id, current_user, managed_branch_id)
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except PermissionError as exc:
        return {'error': str(exc)}, 403
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action('attendance.checked_out', 'attendance', str(attendance.id), current_user.id)
    return serialize_attendance(attendance)


@api_v1.get('/attendance/me')
@role_required('member')
def my_attendance():
    return {'items': member_attendance_history(current_user.id)}


@api_v1.get('/admin/attendance')
@api_v1.get('/attendance')
@role_required('super_admin', 'branch_manager')
def admin_daily_attendance():
    payload, error = load_or_400(AttendanceReportQuerySchema(), request.args.to_dict())
    if error:
        return error
    branch_id = (
        current_user.managed_branch_id
        if current_user.role == 'branch_manager'
        else payload['branch_id']
    )
    if branch_id is None:
        return {'error': 'No managed branch is assigned'}, 403
    require_branch(branch_id)
    return {'items': branch_daily_attendance(branch_id, payload.get('date', date.today()))}


@api_v1.get('/admin/attendance/report')
@api_v1.get('/attendance/report')
@role_required('super_admin', 'branch_manager')
def admin_attendance_report():
    payload, error = load_or_400(AttendanceReportQuerySchema(), request.args.to_dict())
    if error:
        return error
    branch_id = (
        current_user.managed_branch_id
        if current_user.role == 'branch_manager'
        else payload['branch_id']
    )
    if branch_id is None:
        return {'error': 'No managed branch is assigned'}, 403
    require_branch(branch_id)
    date_from = payload.get('date_from', date.today())
    date_to = payload.get('date_to', date_from)
    if date_to < date_from:
        return {'error': 'date_to cannot be before date_from'}, 400
    return attendance_report(branch_id, date_from, date_to)


@api_v1.post('/membership-plans')
@role_required('super_admin')
def create_membership_plan():
    payload, error = load_or_400(MembershipPlanCreateSchema(), request.get_json() or {})
    if error:
        return error
    try:
        plan = create_plan_record(**payload)
    except ValueError as exc:
        return {'error': str(exc)}, 400

    actor_id = int(get_jwt_identity())
    log_action('membership_plan.created', 'membership_plan', str(plan.id), actor_user_id=actor_id)
    return serialize_membership_plan(plan), 201


@api_v1.get('/admin/membership-plans')
@api_v1.get('/plans')
@role_required('super_admin')
def admin_list_membership_plans():
    return {'items': list_managed_membership_plans()}


@api_v1.post('/admin/membership-plans')
@api_v1.post('/plans')
@role_required('super_admin')
def admin_create_membership_plan():
    payload, error = load_or_400(MembershipPlanCreateSchema(), request.get_json() or {})
    if error:
        return error
    try:
        plan = create_plan_record(**payload)
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action(
        'membership_plan.created',
        'membership_plan',
        str(plan.id),
        actor_user_id=current_user.id,
    )
    return serialize_membership_plan(plan), 201


@api_v1.patch('/admin/membership-plans/<int:plan_id>')
@api_v1.patch('/plans/<int:plan_id>')
@role_required('super_admin')
def admin_update_membership_plan(plan_id: int):
    payload, error = load_or_400(MembershipPlanUpdateSchema(), request.get_json() or {})
    if error:
        return error
    if not payload:
        return {'error': 'At least one field is required'}, 400
    try:
        plan = update_membership_plan(plan_id, payload)
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action(
        'membership_plan.updated',
        'membership_plan',
        str(plan.id),
        actor_user_id=current_user.id,
    )
    return serialize_membership_plan(plan)


@api_v1.post('/memberships')
@role_required('super_admin')
def create_membership():
    payload, error = load_or_400(MembershipCreateSchema(), request.get_json() or {})
    if error:
        return error

    try:
        membership = create_membership_record(
            user_id=payload['user_id'], plan_id=payload['plan_id']
        )
    except ValueError as exc:
        return {'error': str(exc)}, 404

    actor_id = int(get_jwt_identity())
    log_action('membership.created', 'membership', str(membership.id), actor_user_id=actor_id)
    return MembershipDumpSchema().dump(membership), 201


@api_v1.post('/payments/initialize')
@api_v1.post('/payments')
@jwt_required()
def payments_initialize():
    payload, error = load_or_400(PaymentInitializeSchema(), request.get_json() or {})
    if error:
        return error

    user_id = int(get_jwt_identity())
    try:
        payment, authorization_url = initialize_payment(
            user_id=user_id,
            plan_id=payload['plan_id'],
            branch_id=payload.get('branch_id'),
            billing_email=payload.get('billing_email'),
        )
    except ValueError as exc:
        return {'error': str(exc)}, 400
    except RuntimeError as exc:
        return {'error': str(exc)}, 502

    log_action('payment.initialized', 'payment', str(payment.id), actor_user_id=user_id)
    body = PaymentDumpSchema().dump(payment)
    body['authorization_url'] = authorization_url
    return body, 201


@api_v1.put('/member/profile')
@api_v1.put('/members/me/profile')
@role_required('member')
def update_member_profile():
    payload, error = load_or_400(MemberProfileSchema(), request.get_json() or {})
    if error:
        return error
    try:
        profile = save_member_profile(current_user.id, payload)
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action(
        'member.profile_updated', 'member_profile', str(profile.id), actor_user_id=current_user.id
    )
    return {
        'membership_number': profile.membership_number,
        'preferred_branch_id': profile.preferred_branch_id,
    }


@api_v1.get('/member/dashboard')
@api_v1.get('/members/me/dashboard')
@jwt_required()
def get_member_dashboard():
    return member_dashboard(current_user.id)


@api_v1.get('/memberships/me')
@role_required('member')
def get_my_memberships():
    return membership_account(current_user.id)


def _initialize_membership_action(action: str):
    payload, error = load_or_400(MembershipActionSchema(), request.get_json() or {})
    if error:
        return error
    try:
        payment, authorization_url = initialize_membership_action(
            current_user.id, action, payload.get('plan_id'), payload.get('billing_email')
        )
    except ValueError as exc:
        return {'error': str(exc)}, 400
    except RuntimeError as exc:
        return {'error': str(exc)}, 502
    log_action(
        f'membership.{action}_initialized',
        'payment',
        str(payment.id),
        actor_user_id=current_user.id,
    )
    body = PaymentDumpSchema().dump(payment)
    body['authorization_url'] = authorization_url
    return body, 201


@api_v1.post('/memberships/renew')
@role_required('member')
def renew_membership():
    return _initialize_membership_action('renewal')


@api_v1.post('/memberships/change-plan')
@role_required('member')
def change_membership_plan():
    return _initialize_membership_action('plan_change')


@api_v1.post('/memberships/freeze-requests')
@api_v1.post('/freezes')
@role_required('member')
def create_freeze_request():
    payload, error = load_or_400(FreezeRequestCreateSchema(), request.get_json() or {})
    if error:
        return error
    try:
        record = request_freeze(current_user.id, **payload)
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action(
        'membership.freeze_requested',
        'freeze_request',
        str(record.id),
        current_user.id,
        {
            'start_date': record.start_date.isoformat(),
            'end_date': record.end_date.isoformat(),
            'reason': record.reason,
        },
    )
    return serialize_freeze(record), 201


@api_v1.get('/admin/freeze-requests')
@api_v1.get('/freezes')
@role_required('super_admin', 'branch_manager')
def get_pending_freeze_requests():
    if current_user.role == 'branch_manager' and current_user.managed_branch_id is None:
        return {'error': 'No managed branch is assigned'}, 403
    branch_id = current_user.managed_branch_id if current_user.role == 'branch_manager' else None
    return {'items': pending_freezes(branch_id)}


@api_v1.patch('/admin/freeze-requests/<int:request_id>')
@api_v1.patch('/freezes/<int:request_id>')
@role_required('super_admin', 'branch_manager')
def update_freeze_request(request_id: int):
    payload, error = load_or_400(FreezeReviewSchema(), request.get_json() or {})
    if error:
        return error
    if current_user.role == 'branch_manager' and current_user.managed_branch_id is None:
        return {'error': 'No managed branch is assigned'}, 403
    branch_id = current_user.managed_branch_id if current_user.role == 'branch_manager' else None
    try:
        record = review_freeze(
            request_id,
            current_user.id,
            branch_id,
            payload['decision'],
            payload.get('notes'),
        )
    except ValueError as exc:
        return {'error': str(exc)}, 400
    except PermissionError as exc:
        return {'error': str(exc)}, 403
    log_action(
        f'membership.freeze_{record.status}',
        'freeze_request',
        str(record.id),
        current_user.id,
        {
            'decision': record.status,
            'notes': record.review_notes,
            'adjustment_days': (
                (record.end_date - record.start_date).days + 1 if record.status == 'approved' else 0
            ),
            'membership_end_date': (
                record.membership.end_date.isoformat() if record.membership.end_date else None
            ),
        },
    )
    return serialize_freeze(record)


@api_v1.post('/payments/verify/<string:reference>')
@api_v1.post('/payments/<string:reference>/verify')
@jwt_required()
def payments_verify(reference: str):
    require_payment_access(reference)
    try:
        payment = verify_payment(reference)
    except ValueError as exc:
        return {'error': str(exc)}, 400
    except RuntimeError as exc:
        return {'error': str(exc)}, 502

    user_id = int(get_jwt_identity())
    log_action('payment.verified', 'payment', str(payment.id), actor_user_id=user_id)
    return PaymentDumpSchema().dump(payment)


@api_v1.get('/payments/receipt/<string:reference>')
@api_v1.get('/invoices/<string:reference>/receipt')
@jwt_required()
def payment_receipt(reference: str):
    require_payment_access(reference)
    receipt = get_receipt_for_reference(reference)
    if receipt is None:
        return {'error': 'Receipt not found'}, 404
    return PaymentReceiptDumpSchema().dump(receipt)


@api_v1.get('/payments/invoice/<string:reference>')
@api_v1.get('/invoices/<string:reference>')
@jwt_required()
def payment_invoice(reference: str):
    require_payment_access(reference)
    invoice = get_invoice_for_reference(reference)
    if invoice is None:
        return {'error': 'Invoice not found'}, 404
    return InvoiceDumpSchema().dump(invoice)


@api_v1.post('/webhooks/paystack')
@api_v1.post('/payments/webhooks/paystack')
def paystack_webhook():
    if not request.is_json:
        return {'error': 'Content-Type must be application/json'}, 415
    raw_payload = request.get_data() or b''
    signature = request.headers.get('x-paystack-signature')
    if not is_valid_paystack_signature(raw_payload, signature):
        return {'error': 'Invalid signature'}, 401

    payload, error = load_or_400(WebhookSchema(), request.get_json(silent=True) or {})
    if error:
        return error

    event_id, is_duplicate, status = handle_paystack_event(signature=signature, payload=payload)

    log_action(
        'webhook.processed',
        'webhook_event',
        str(event_id),
        metadata_json={'event': payload['event'], 'duplicate': is_duplicate, 'status': status},
    )

    if status == 'failed':
        return {'status': 'failed', 'event_id': event_id}, 500

    return {'status': status, 'event_id': event_id, 'duplicate': is_duplicate}


@api_v1.get('/notifications')
@jwt_required()
def notifications_list():
    user_id = int(get_jwt_identity())
    records = list_notifications(user_id)
    return {'items': NotificationDumpSchema(many=True).dump(records)}


@api_v1.patch('/notifications/<int:notification_id>/read')
@jwt_required()
def notification_mark_read(notification_id: int):
    record = mark_notification_read(notification_id, int(get_jwt_identity()))
    if record is None:
        return {'error': 'Notification not found'}, 404
    return NotificationDumpSchema().dump(record)


@api_v1.patch('/notifications/read-all')
@jwt_required()
def notifications_mark_all_read():
    count = mark_all_notifications_read(int(get_jwt_identity()))
    return {'status': 'read', 'updated': count}


@api_v1.delete('/notifications/all')
@jwt_required()
def notifications_delete_all():
    count = delete_all_notifications(int(get_jwt_identity()))
    return {'status': 'deleted', 'deleted': count}


@api_v1.delete('/notifications/<int:notification_id>')
@jwt_required()
def notification_delete(notification_id: int):
    if not delete_notification(notification_id, int(get_jwt_identity())):
        return {'error': 'Notification not found'}, 404
    return {'status': 'deleted'}


@api_v1.post('/notifications')
@role_required('super_admin')
def notifications_create():
    payload, error = load_or_400(NotificationCreateSchema(), request.get_json() or {})
    if error:
        return error

    record = queue_notification(**payload)
    actor_id = int(get_jwt_identity())
    log_action('notification.queued', 'notification', str(record.id), actor_user_id=actor_id)
    return NotificationDumpSchema().dump(record), 201


@api_v1.post('/admin/notifications/announcements')
@api_v1.post('/notifications/announcements')
@role_required('super_admin')
def notifications_announce():
    payload, error = load_or_400(AnnouncementSchema(), request.get_json() or {})
    if error:
        return error
    scheduled_for = payload.get('scheduled_for')
    now = datetime.now(timezone.utc)
    if scheduled_for and scheduled_for.tzinfo is None:
        scheduled_for = scheduled_for.replace(tzinfo=timezone.utc)
    if scheduled_for and scheduled_for > now:
        try:
            job_id = schedule_announcement(
                scheduled_for,
                payload['title'],
                payload['message'],
                payload['audience'],
                payload['channels'],
            )
        except Exception:
            return {'error': 'Background job service is temporarily unavailable'}, 503
        log_action(
            'notification.announcement_scheduled',
            'background_job',
            job_id,
            current_user.id,
            {'audience': payload['audience'], 'scheduled_for': scheduled_for.isoformat()},
        )
        return {
            'status': 'scheduled',
            'job_id': job_id,
            'scheduled_for': scheduled_for.isoformat(),
        }, 202
    records = announce(
        payload['title'], payload['message'], payload['audience'], tuple(payload['channels'])
    )
    log_action(
        'notification.announcement_sent',
        'notification',
        'bulk',
        current_user.id,
        {
            'audience': payload['audience'],
            'channels': payload['channels'],
            'recipient_records': len(records),
        },
    )
    email_records = [record for record in records if record.channel == 'email']
    return {
        'status': 'sent',
        'notification_records': len(records),
        'recipient_accounts': len({record.user_id for record in records}),
        'in_app_sent': sum(
            record.channel == 'in_app' and record.status == 'sent' for record in records
        ),
        'email_sent': sum(record.status == 'sent' for record in email_records),
        'email_failed': sum(record.status == 'failed' for record in email_records),
    }, 201


@api_v1.get('/reports/overview')
@role_required('super_admin', 'finance_admin')
def reports_overview():
    return platform_overview()


@api_v1.get('/reports/<string:report_name>')
@role_required('super_admin', 'finance_admin', 'branch_manager')
def reporting_dataset(report_name: str):
    if current_user.role == 'branch_manager' and current_user.managed_branch_id is None:
        return {'error': 'No managed branch is assigned'}, 403
    forced_branch_id = (
        current_user.managed_branch_id if current_user.role == 'branch_manager' else None
    )
    try:
        return report_dataset(report_name, request.args, forced_branch_id)
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except ValueError as exc:
        return {'error': str(exc)}, 400


@api_v1.get('/admin/payments')
@api_v1.get('/payments')
@role_required('super_admin', 'finance_admin')
def admin_payments():
    try:
        return finance_payments(request.args)
    except ValueError as exc:
        return {'error': str(exc)}, 400


@api_v1.get('/admin/payments/<int:payment_id>')
@api_v1.get('/payments/<int:payment_id>')
@role_required('super_admin', 'finance_admin')
def admin_payment_detail(payment_id: int):
    payment = finance_payment_detail(payment_id)
    return payment if payment else ({'error': 'Payment not found'}, 404)


@api_v1.post('/admin/payments/<int:payment_id>/refund')
@api_v1.post('/payments/<int:payment_id>/refund')
@role_required('super_admin', 'finance_admin')
def admin_payment_refund(payment_id: int):
    try:
        payment, initiated = refund_payment(payment_id)
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except ValueError as exc:
        return {'error': str(exc)}, 400
    except RuntimeError as exc:
        return {'error': str(exc)}, 502
    if initiated:
        log_action(
            'payment.refunded',
            'payment',
            str(payment.id),
            current_user.id,
            {'reference': payment.paystack_reference, 'amount_kobo': payment.amount_kobo},
        )
    return finance_payment_detail(payment.id)


@api_v1.get('/audit-logs')
@api_v1.get('/admin/audit-logs')
@api_v1.get('/reports/audit-logs')
@role_required('super_admin')
def audit_logs():
    try:
        return audit_log_page(request.args)
    except ValueError as exc:
        return {'error': str(exc)}, 400


@api_v1.get('/admin/staff')
@role_required('super_admin')
def admin_list_staff():
    return {'items': list_staff()}


@api_v1.post('/admin/staff')
@role_required('super_admin')
def admin_create_staff():
    payload, error = load_or_400(StaffCreateSchema(), request.get_json(silent=True) or {})
    if error:
        return error
    try:
        user = create_staff(**payload)
    except ValueError as exc:
        return {'error': str(exc)}, 400
    log_action(
        'staff.created',
        'user',
        str(user.id),
        current_user.id,
        {'role': user.role, 'branch_id': payload.get('branch_id')},
    )
    return serialize_staff(user), 201


@api_v1.patch('/admin/users/<int:user_id>')
@api_v1.patch('/users/<int:user_id>')
@role_required('super_admin')
def admin_update_user(user_id: int):
    payload, error = load_or_400(AdminUserUpdateSchema(), request.get_json() or {})
    if error:
        return error
    try:
        user, previous = update_user_access(user_id, current_user.id, payload)
    except LookupError as exc:
        return {'error': str(exc)}, 404
    except ValueError as exc:
        return {'error': str(exc)}, 400
    current = serialize_user_access(user)
    if previous['role'] != user.role:
        log_action(
            'user.role_changed',
            'user',
            str(user.id),
            current_user.id,
            {'before': previous['role'], 'after': user.role},
        )
    if previous['is_active'] != user.is_active:
        log_action(
            'user.reactivated' if user.is_active else 'user.suspended',
            'user',
            str(user.id),
            current_user.id,
            {'before': previous['is_active'], 'after': user.is_active},
        )
    if previous['managed_branch_id'] != user.managed_branch_id:
        log_action(
            'user.branch_assignment_changed',
            'user',
            str(user.id),
            current_user.id,
            {'before': previous['managed_branch_id'], 'after': user.managed_branch_id},
        )
    return current
