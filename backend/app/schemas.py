from marshmallow import EXCLUDE, Schema, ValidationError, fields, validate


class RegisterSchema(Schema):
    email = fields.Email(required=True)
    full_name = fields.String(required=True, validate=validate.Length(min=2, max=120))
    password = fields.String(required=True, validate=validate.Length(min=8, max=128))
    role = fields.String(load_default='member', validate=validate.OneOf(['member']))
    terms_accepted = fields.Boolean(required=True, validate=validate.Equal(True))


class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.String(required=True)


class BranchWriteSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    name = fields.String(required=True, validate=validate.Length(min=2, max=120))
    city = fields.String(required=True, validate=validate.Length(min=2, max=120))
    state = fields.String(required=True, validate=validate.Length(min=2, max=120))
    address = fields.String(required=True, validate=validate.Length(min=5, max=500))
    phone = fields.String(allow_none=True, validate=validate.Length(max=30))
    opening_hours = fields.Dict(keys=fields.String(), values=fields.String(), load_default=dict)
    facilities = fields.List(
        fields.String(validate=validate.Length(min=1, max=80)), load_default=list
    )
    status = fields.String(load_default='active', validate=validate.OneOf(['active', 'inactive']))
    available_plan_ids = fields.List(fields.Integer(strict=True), load_default=list)


class BranchUpdateSchema(BranchWriteSchema):
    name = fields.String(validate=validate.Length(min=2, max=120))
    city = fields.String(validate=validate.Length(min=2, max=120))
    state = fields.String(validate=validate.Length(min=2, max=120))
    address = fields.String(validate=validate.Length(min=5, max=500))
    phone = fields.String(allow_none=True, validate=validate.Length(max=30))
    opening_hours = fields.Dict(keys=fields.String(), values=fields.String())
    facilities = fields.List(fields.String(validate=validate.Length(min=1, max=80)))
    status = fields.String(validate=validate.OneOf(['active', 'inactive']))
    available_plan_ids = fields.List(fields.Integer(strict=True))


class ClassCreateSchema(Schema):
    title = fields.String(required=True, validate=validate.Length(min=2, max=120))
    trainer_name = fields.String(validate=validate.Length(min=2, max=120))
    trainer_id = fields.Integer(strict=True, allow_none=True, load_default=None)
    branch_id = fields.Integer(required=True)
    start_time = fields.DateTime(required=True)
    end_time = fields.DateTime(allow_none=True, load_default=None)
    capacity = fields.Integer(required=True, validate=validate.Range(min=1, max=500))


class ClassUpdateSchema(Schema):
    title = fields.String(validate=validate.Length(min=2, max=120))
    trainer_name = fields.String(validate=validate.Length(min=2, max=120))
    trainer_id = fields.Integer(strict=True, allow_none=True)
    branch_id = fields.Integer(strict=True)
    start_time = fields.DateTime()
    end_time = fields.DateTime(allow_none=True)
    capacity = fields.Integer(validate=validate.Range(min=1, max=500))
    status = fields.String(validate=validate.OneOf(['scheduled', 'completed', 'cancelled']))


class BookingSchema(Schema):
    class_id = fields.Integer(required=True)


class AttendanceSchema(Schema):
    user_id = fields.Integer(required=True)
    class_id = fields.Integer(required=True)


class GymCheckInSchema(Schema):
    branch_id = fields.Integer(required=True, strict=True)


class ManualCheckInSchema(GymCheckInSchema):
    user_id = fields.Integer(required=True, strict=True)


class AttendanceReportQuerySchema(Schema):
    # Query-string values arrive as strings, so Marshmallow must coerce this
    # value before the service receives it.
    branch_id = fields.Integer(required=True)
    date = fields.Date()
    date_from = fields.Date()
    date_to = fields.Date()


class PaymentInitializeSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    plan_id = fields.Integer(required=True)
    branch_id = fields.Integer()
    billing_email = fields.Email()


class MemberProfileSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    phone = fields.String(required=True, validate=validate.Regexp(r'^\+234\d{10}$'))
    date_of_birth = fields.Date(required=True)
    emergency_contact_name = fields.String(required=True, validate=validate.Length(min=2, max=120))
    emergency_contact_phone = fields.String(
        required=True, validate=validate.Regexp(r'^\+234\d{10}$')
    )
    preferred_branch_id = fields.Integer(required=True, strict=True)
    fitness_goals = fields.String(required=True, validate=validate.Length(min=2, max=2000))


class MembershipCreateSchema(Schema):
    user_id = fields.Integer(required=True)
    plan_id = fields.Integer(required=True)


class StaffCreateSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    full_name = fields.String(required=True, validate=validate.Length(min=2, max=120))
    email = fields.Email(required=True, validate=validate.Length(max=255))
    password = fields.String(required=True, validate=validate.Length(min=8, max=128))
    role = fields.String(
        required=True,
        validate=validate.OneOf(['trainer', 'branch_manager', 'finance_admin', 'super_admin']),
    )
    branch_id = fields.Integer(allow_none=True, load_default=None)


class AdminUserUpdateSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    role = fields.String(
        validate=validate.OneOf(
            ['member', 'trainer', 'branch_manager', 'finance_admin', 'super_admin']
        )
    )
    is_active = fields.Boolean()
    managed_branch_id = fields.Integer(allow_none=True)


class NotificationCreateSchema(Schema):
    user_id = fields.Integer(required=True)
    channel = fields.String(
        load_default='in_app',
        validate=validate.OneOf(['in_app', 'email', 'sms', 'push', 'whatsapp']),
    )
    title = fields.String(required=True, validate=validate.Length(min=1, max=120))
    message = fields.String(required=True, validate=validate.Length(min=1, max=2000))


class AnnouncementSchema(Schema):
    title = fields.String(required=True, validate=validate.Length(min=1, max=120))
    message = fields.String(required=True, validate=validate.Length(min=1, max=2000))
    audience = fields.String(
        load_default='all',
        validate=validate.OneOf(
            ['all', 'member', 'trainer', 'branch_manager', 'finance_admin', 'super_admin']
        ),
    )
    channels = fields.List(
        fields.String(validate=validate.OneOf(['in_app', 'email', 'sms', 'whatsapp'])),
        load_default=lambda: ['in_app'],
        validate=validate.Length(min=1),
    )
    scheduled_for = fields.DateTime(allow_none=True, load_default=None)


class WebhookSchema(Schema):
    event = fields.String(required=True)
    data = fields.Dict(required=True)


class MembershipDumpSchema(Schema):
    id = fields.Integer()
    user_id = fields.Integer()
    plan_id = fields.Integer()
    status = fields.String()


class ClassDumpSchema(Schema):
    id = fields.Integer()
    title = fields.String()
    trainer_name = fields.String()
    trainer_id = fields.Integer(allow_none=True)
    branch_id = fields.Integer()
    branch_name = fields.String()
    start_time = fields.DateTime()
    end_time = fields.DateTime(allow_none=True)
    capacity = fields.Integer()
    status = fields.String()
    confirmed_count = fields.Integer()
    available_spots = fields.Integer()
    booking_status = fields.String(allow_none=True)


class NotificationDumpSchema(Schema):
    id = fields.Integer()
    user_id = fields.Integer()
    channel = fields.String()
    title = fields.String()
    message = fields.String()
    status = fields.String()
    created_at = fields.DateTime()
    read_at = fields.DateTime(allow_none=True)


class PaymentDumpSchema(Schema):
    id = fields.Integer()
    user_id = fields.Integer()
    plan_id = fields.Integer()
    home_branch_id = fields.Integer(allow_none=True)
    billing_email = fields.Email(allow_none=True)
    amount_kobo = fields.Integer()
    currency = fields.String()
    status = fields.String()
    paystack_reference = fields.String()
    paystack_access_code = fields.String(allow_none=True)
    activated_membership_id = fields.Integer(allow_none=True)
    membership_action = fields.String()
    source_membership_id = fields.Integer(allow_none=True)


class MembershipActionSchema(Schema):
    plan_id = fields.Integer(strict=True, allow_none=True, load_default=None)
    billing_email = fields.Email(allow_none=True, load_default=None)


class FreezeRequestCreateSchema(Schema):
    start_date = fields.Date(required=True)
    end_date = fields.Date(required=True)
    reason = fields.String(allow_none=True, load_default=None, validate=validate.Length(max=1000))


class FreezeReviewSchema(Schema):
    decision = fields.String(required=True, validate=validate.OneOf(['approved', 'rejected']))
    notes = fields.String(allow_none=True, load_default=None, validate=validate.Length(max=1000))


class PaymentReceiptDumpSchema(Schema):
    id = fields.Integer()
    payment_id = fields.Integer()
    receipt_number = fields.String()
    issued_to_user_id = fields.Integer()
    payload_json = fields.Dict()
    issued_at = fields.DateTime()


class InvoiceDumpSchema(Schema):
    id = fields.Integer()
    invoice_number = fields.String()
    user_id = fields.Integer()
    membership_id = fields.Integer(allow_none=True)
    amount_kobo = fields.Integer()
    currency = fields.String()
    status = fields.String()
    issued_at = fields.DateTime(allow_none=True)
    due_at = fields.DateTime(allow_none=True)
    paid_at = fields.DateTime(allow_none=True)
    line_items = fields.Dict(allow_none=True)


class AuditDumpSchema(Schema):
    id = fields.Integer()
    actor_user_id = fields.Integer(allow_none=True)
    action = fields.String()
    entity_type = fields.String()
    entity_id = fields.String()
    metadata_json = fields.Dict(allow_none=True)
    created_at = fields.DateTime()


def load_or_400(schema: Schema, payload: dict):
    try:
        return schema.load(payload), None
    except ValidationError as exc:
        return None, (
            {
                'error': 'Validation failed',
                'code': 'validation_error',
                'details': exc.messages,
            },
            400,
        )


class MembershipPlanCreateSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    name = fields.String(required=True, validate=validate.Length(min=1, max=80))
    price_kobo = fields.Integer(required=True, strict=True, validate=validate.Range(min=0))
    duration_days = fields.Integer(required=True, strict=True, validate=validate.Range(min=1))
    booking_limit_per_week = fields.Integer(
        required=True, strict=True, validate=validate.Range(min=0)
    )
    joining_fee_kobo = fields.Integer(load_default=0, strict=True, validate=validate.Range(min=0))
    guest_passes_per_month = fields.Integer(
        load_default=0, strict=True, validate=validate.Range(min=0)
    )
    freeze_enabled = fields.Boolean(load_default=False)
    freeze_min_days = fields.Integer(load_default=0, strict=True, validate=validate.Range(min=0))
    freeze_max_days = fields.Integer(load_default=0, strict=True, validate=validate.Range(min=0))
    class_access = fields.Boolean(load_default=True)
    all_day_access = fields.Boolean(load_default=True)
    branch_scope = fields.String(
        load_default='all', validate=validate.OneOf(['single', 'selected', 'all'])
    )
    status = fields.String(load_default='active', validate=validate.OneOf(['active', 'inactive']))
    available_branch_ids = fields.List(fields.Integer(strict=True), load_default=list)


class MembershipPlanUpdateSchema(MembershipPlanCreateSchema):
    name = fields.String(validate=validate.Length(min=1, max=80))
    price_kobo = fields.Integer(strict=True, validate=validate.Range(min=0))
    duration_days = fields.Integer(strict=True, validate=validate.Range(min=1))
    booking_limit_per_week = fields.Integer(strict=True, validate=validate.Range(min=0))
    joining_fee_kobo = fields.Integer(strict=True, validate=validate.Range(min=0))
    guest_passes_per_month = fields.Integer(strict=True, validate=validate.Range(min=0))
    freeze_enabled = fields.Boolean()
    freeze_min_days = fields.Integer(strict=True, validate=validate.Range(min=0))
    freeze_max_days = fields.Integer(strict=True, validate=validate.Range(min=0))
    class_access = fields.Boolean()
    all_day_access = fields.Boolean()
    branch_scope = fields.String(validate=validate.OneOf(['single', 'selected', 'all']))
    status = fields.String(validate=validate.OneOf(['active', 'inactive']))
    available_branch_ids = fields.List(fields.Integer(strict=True))
