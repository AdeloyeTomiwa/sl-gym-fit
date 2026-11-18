from datetime import datetime, timezone

from app.extensions import db


def utcnow():
    """Persist UTC; MySQL DATETIME values are read back without a timezone."""
    return datetime.now(timezone.utc)


class Timestamps:
    created_at = db.Column(
        db.DateTime, nullable=False, default=utcnow, server_default=db.func.current_timestamp()
    )
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=utcnow,
        server_default=db.func.current_timestamp(),
        onupdate=utcnow,
    )


class SoftDelete:
    deleted_at = db.Column(db.DateTime, nullable=True, index=True)


role_permissions = db.Table(
    'role_permissions',
    db.Column('role_id', db.Integer, db.ForeignKey('roles.id'), primary_key=True),
    db.Column(
        'permission_id', db.Integer, db.ForeignKey('permissions.id'), primary_key=True, index=True
    ),
    db.Column(
        'created_at', db.DateTime, nullable=False, server_default=db.func.current_timestamp()
    ),
)

plan_branches = db.Table(
    'plan_branches',
    db.Column('plan_id', db.Integer, db.ForeignKey('membership_plans.id'), primary_key=True),
    db.Column('branch_id', db.Integer, db.ForeignKey('branches.id'), primary_key=True, index=True),
    db.Column(
        'created_at', db.DateTime, nullable=False, server_default=db.func.current_timestamp()
    ),
)


class Role(Timestamps, db.Model):
    __tablename__ = 'roles'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(30), nullable=False, unique=True)
    description = db.Column(db.String(255), nullable=True)
    permissions = db.relationship('Permission', secondary=role_permissions, back_populates='roles')
    users = db.relationship('User', back_populates='role_record', passive_deletes='all')


class Permission(Timestamps, db.Model):
    __tablename__ = 'permissions'
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(100), nullable=False, unique=True)
    description = db.Column(db.String(255), nullable=True)
    roles = db.relationship('Role', secondary=role_permissions, back_populates='permissions')


class User(SoftDelete, Timestamps, db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    full_name = db.Column(db.String(120), nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(
        db.String(30),
        db.ForeignKey('roles.name', name='fk_users_role'),
        nullable=False,
        default='member',
        server_default='member',
        index=True,
    )
    managed_branch_id = db.Column(
        db.Integer, db.ForeignKey('branches.id'), nullable=True, index=True
    )
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    role_record = db.relationship('Role', back_populates='users')
    member_profile = db.relationship(
        'MemberProfile', back_populates='user', uselist=False, passive_deletes='all'
    )
    memberships = db.relationship('Membership', back_populates='user', passive_deletes='all')
    payments = db.relationship('Payment', back_populates='user', passive_deletes='all')
    trainer_profile = db.relationship(
        'Trainer', back_populates='user', uselist=False, passive_deletes='all'
    )


class Branch(SoftDelete, Timestamps, db.Model):
    __tablename__ = 'branches'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    city = db.Column(db.String(120), nullable=False)
    state = db.Column(db.String(120), nullable=True, index=True)
    country_code = db.Column(db.String(2), nullable=False, default='NG', server_default='NG')

    address = db.Column(db.String(500), nullable=True)
    phone = db.Column(db.String(30), nullable=True)
    latitude = db.Column(db.Numeric(10, 7), nullable=True)
    longitude = db.Column(db.Numeric(10, 7), nullable=True)
    opening_hours = db.Column(db.JSON, nullable=True)
    facilities = db.Column(db.JSON, nullable=True)
    status = db.Column(db.String(20), nullable=False, default='active', server_default='active')
    plans = db.relationship('MembershipPlan', secondary=plan_branches, back_populates='branches')
    __table_args__ = (
        db.Index('ix_branches_city_status', 'city', 'status'),
        db.CheckConstraint("status IN ('active','inactive')", name='ck_branches_status'),
        db.CheckConstraint(
            'latitude IS NULL OR (latitude >= -90 AND latitude <= 90)', name='ck_branches_latitude'
        ),
        db.CheckConstraint(
            'longitude IS NULL OR (longitude >= -180 AND longitude <= 180)',
            name='ck_branches_longitude',
        ),
    )


class MembershipPlan(SoftDelete, Timestamps, db.Model):
    __tablename__ = 'membership_plans'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), nullable=False, unique=True)
    price_kobo = db.Column(db.Integer, nullable=False)
    duration_days = db.Column(db.Integer, nullable=False)
    booking_limit_per_week = db.Column(db.Integer, nullable=False)

    joining_fee_kobo = db.Column(db.Integer, nullable=False, default=0, server_default='0')
    guest_passes_per_month = db.Column(db.Integer, nullable=False, default=0, server_default='0')
    freeze_enabled = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    freeze_min_days = db.Column(db.Integer, nullable=False, default=0, server_default='0')
    freeze_max_days = db.Column(db.Integer, nullable=False, default=0, server_default='0')
    class_access = db.Column(db.Boolean, nullable=False, default=True, server_default=db.true())
    all_day_access = db.Column(db.Boolean, nullable=False, default=True, server_default=db.true())
    branch_scope = db.Column(db.String(20), nullable=False, default='all', server_default='all')
    status = db.Column(
        db.String(20), nullable=False, default='active', server_default='active', index=True
    )
    branches = db.relationship('Branch', secondary=plan_branches, back_populates='plans')
    __table_args__ = (
        db.CheckConstraint('price_kobo >= 0 AND joining_fee_kobo >= 0', name='ck_plans_prices'),
        db.CheckConstraint(
            'duration_days > 0 AND booking_limit_per_week >= 0 AND guest_passes_per_month >= 0',
            name='ck_plans_limits',
        ),
        db.CheckConstraint(
            'freeze_min_days >= 0 AND freeze_max_days >= freeze_min_days', name='ck_plans_freeze'
        ),
        db.CheckConstraint("branch_scope IN ('single','selected','all')", name='ck_plans_scope'),
        db.CheckConstraint("status IN ('active','inactive')", name='ck_plans_status'),
    )


class Membership(Timestamps, db.Model):
    __tablename__ = 'memberships'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    plan_id = db.Column(
        db.Integer, db.ForeignKey('membership_plans.id'), nullable=False, index=True
    )
    status = db.Column(db.String(30), nullable=False, default='active')
    start_date = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    end_date = db.Column(db.DateTime, nullable=True)

    home_branch_id = db.Column(
        db.Integer,
        db.ForeignKey('branches.id', name='fk_memberships_home_branch'),
        nullable=True,
        index=True,
    )
    user = db.relationship('User', back_populates='memberships')
    plan = db.relationship('MembershipPlan')
    home_branch = db.relationship('Branch')
    __table_args__ = (
        db.Index('ix_memberships_user_status_end', 'user_id', 'status', 'end_date'),
        db.CheckConstraint(
            'end_date IS NULL OR end_date >= start_date', name='ck_memberships_dates'
        ),
        db.CheckConstraint(
            "status IN ('pending','active','expired','frozen','cancelled','suspended')",
            name='ck_memberships_status',
        ),
    )


class GymClass(SoftDelete, Timestamps, db.Model):
    __tablename__ = 'classes'

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(120), nullable=False)
    trainer_name = db.Column(db.String(120), nullable=False)
    branch_id = db.Column(db.Integer, db.ForeignKey('branches.id'), nullable=False, index=True)
    start_time = db.Column(db.DateTime, nullable=False)
    capacity = db.Column(db.Integer, nullable=False)

    trainer_id = db.Column(
        db.Integer,
        db.ForeignKey('trainers.id', name='fk_classes_trainer'),
        nullable=True,
        index=True,
    )
    end_time = db.Column(db.DateTime, nullable=True)
    status = db.Column(
        db.String(20), nullable=False, default='scheduled', server_default='scheduled'
    )
    branch = db.relationship('Branch')
    trainer = db.relationship('Trainer')
    bookings = db.relationship('Booking', back_populates='gym_class', passive_deletes='all')
    __table_args__ = (
        db.Index('ix_classes_branch_start', 'branch_id', 'start_time'),
        db.CheckConstraint('capacity > 0', name='ck_classes_capacity'),
        db.CheckConstraint('end_time IS NULL OR end_time > start_time', name='ck_classes_dates'),
        db.CheckConstraint(
            "status IN ('scheduled','completed','cancelled')", name='ck_classes_status'
        ),
    )


class Booking(Timestamps, db.Model):
    __tablename__ = 'class_bookings'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    class_id = db.Column(db.Integer, db.ForeignKey('classes.id'), nullable=False, index=True)
    status = db.Column(db.String(30), nullable=False, default='confirmed')
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    user = db.relationship('User')
    gym_class = db.relationship('GymClass', back_populates='bookings')
    __table_args__ = (
        db.UniqueConstraint('user_id', 'class_id', name='uq_class_bookings_member_class'),
        db.Index('ix_class_bookings_class_status', 'class_id', 'status'),
        db.CheckConstraint(
            "status IN ('confirmed','cancelled','waitlisted','attended','no_show')",
            name='ck_class_bookings_status',
        ),
    )


class Attendance(Timestamps, db.Model):
    __tablename__ = 'attendance'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    class_id = db.Column(db.Integer, db.ForeignKey('classes.id'), nullable=True, index=True)
    validated_by_user_id = db.Column(
        db.Integer, db.ForeignKey('users.id'), nullable=False, index=True
    )
    checked_in_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    branch_id = db.Column(
        db.Integer,
        db.ForeignKey('branches.id', name='fk_attendance_branch'),
        nullable=True,
        index=True,
    )
    method = db.Column(db.String(20), nullable=False, default='staff', server_default='staff')
    status = db.Column(
        db.String(20), nullable=False, default='checked_in', server_default='checked_in'
    )
    checked_out_at = db.Column(db.DateTime, nullable=True)
    user = db.relationship('User', foreign_keys=[user_id])
    validator = db.relationship('User', foreign_keys=[validated_by_user_id])
    gym_class = db.relationship('GymClass')
    branch = db.relationship('Branch')
    __table_args__ = (
        db.UniqueConstraint('user_id', 'class_id', name='uq_attendance_member_class'),
        db.Index('ix_attendance_branch_time', 'branch_id', 'checked_in_at'),
        db.CheckConstraint(
            'branch_id IS NOT NULL OR class_id IS NOT NULL', name='ck_attendance_location'
        ),
        db.CheckConstraint(
            'checked_out_at IS NULL OR checked_out_at >= checked_in_at', name='ck_attendance_times'
        ),
        db.CheckConstraint("method IN ('staff','qr','device')", name='ck_attendance_method'),
        db.CheckConstraint("status IN ('checked_in','checked_out')", name='ck_attendance_status'),
    )


class Payment(Timestamps, db.Model):
    __tablename__ = 'payments'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    plan_id = db.Column(
        db.Integer, db.ForeignKey('membership_plans.id'), nullable=False, index=True
    )
    home_branch_id = db.Column(
        db.Integer,
        db.ForeignKey('branches.id', name='fk_payments_home_branch'),
        nullable=True,
        index=True,
    )
    billing_email = db.Column(db.String(255), nullable=True, index=True)
    membership_action = db.Column(
        db.String(20), nullable=False, default='purchase', server_default='purchase'
    )
    source_membership_id = db.Column(
        db.Integer,
        db.ForeignKey('memberships.id', name='fk_payments_source_membership'),
        nullable=True,
        index=True,
    )
    amount_kobo = db.Column(db.Integer, nullable=False)
    currency = db.Column(db.String(10), nullable=False, default='NGN')
    status = db.Column(db.String(30), nullable=False, default='pending')
    paystack_reference = db.Column(db.String(120), unique=True, nullable=False)
    paystack_access_code = db.Column(db.String(120), nullable=True)
    verification_payload_json = db.Column(db.JSON, nullable=True)
    verified_at = db.Column(db.DateTime, nullable=True)
    activated_membership_id = db.Column(
        db.Integer, db.ForeignKey('memberships.id'), nullable=True, index=True
    )
    membership_activated_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    paid_at = db.Column(db.DateTime, nullable=True)

    invoice_id = db.Column(
        db.Integer,
        db.ForeignKey('invoices.id', name='fk_payments_invoice'),
        nullable=True,
        index=True,
    )
    user = db.relationship('User', back_populates='payments')
    plan = db.relationship('MembershipPlan')
    home_branch = db.relationship('Branch')
    membership = db.relationship('Membership', foreign_keys=[activated_membership_id])
    source_membership = db.relationship('Membership', foreign_keys=[source_membership_id])
    invoice = db.relationship('Invoice', back_populates='payments')
    __table_args__ = (
        db.Index('ix_payments_user_status_created', 'user_id', 'status', 'created_at'),
        db.CheckConstraint('amount_kobo >= 0', name='ck_payments_amount'),
        db.CheckConstraint(
            "status IN ('pending','paid','failed','abandoned','refunded')",
            name='ck_payments_status',
        ),
        db.CheckConstraint(
            "membership_action IN ('purchase','renewal','plan_change')",
            name='ck_payments_membership_action',
        ),
    )


class PaymentReceipt(db.Model):
    __tablename__ = 'payment_receipts'

    id = db.Column(db.Integer, primary_key=True)
    payment_id = db.Column(db.Integer, db.ForeignKey('payments.id'), nullable=False, unique=True)
    receipt_number = db.Column(db.String(80), nullable=False, unique=True, index=True)
    issued_to_user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    payload_json = db.Column(db.JSON, nullable=False)
    issued_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    payment = db.relationship(
        'Payment', backref=db.backref('receipt', uselist=False, passive_deletes='all')
    )
    issued_to = db.relationship('User')


class Notification(Timestamps, db.Model):
    __tablename__ = 'notifications'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    channel = db.Column(db.String(30), nullable=False, default='email')
    title = db.Column(db.String(120), nullable=False)
    message = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(30), nullable=False, default='queued')
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    read_at = db.Column(db.DateTime, nullable=True)
    sent_at = db.Column(db.DateTime, nullable=True)
    user = db.relationship('User')
    __table_args__ = (
        db.Index('ix_notifications_user_status_created', 'user_id', 'status', 'created_at'),
        db.CheckConstraint(
            "status IN ('queued','sent','failed','read')", name='ck_notifications_status'
        ),
        db.CheckConstraint(
            "channel IN ('email','sms','push','in_app','whatsapp')", name='ck_notifications_channel'
        ),
    )


class AuditLog(db.Model):
    __tablename__ = 'audit_logs'

    id = db.Column(db.Integer, primary_key=True)
    actor_user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True, index=True)
    action = db.Column(db.String(120), nullable=False)
    entity_type = db.Column(db.String(120), nullable=False)
    entity_id = db.Column(db.String(120), nullable=False)
    metadata_json = db.Column(db.JSON, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    actor = db.relationship('User')
    __table_args__ = (
        db.Index('ix_audit_entity_created', 'entity_type', 'entity_id', 'created_at'),
        db.Index('ix_audit_created', 'created_at'),
    )


class WebhookEvent(Timestamps, db.Model):
    __tablename__ = 'webhook_events'

    id = db.Column(db.Integer, primary_key=True)
    provider = db.Column(db.String(50), nullable=False)
    event_type = db.Column(db.String(120), nullable=False)
    event_key = db.Column(db.String(255), nullable=False, unique=True, index=True)
    payload_hash = db.Column(db.String(128), nullable=False, index=True)
    signature = db.Column(db.String(255), nullable=True)
    payload_json = db.Column(db.JSON, nullable=False)
    status = db.Column(db.String(30), nullable=False, default='received')
    error_message = db.Column(db.String(500), nullable=True)
    processed_at = db.Column(db.DateTime, nullable=True)

    __table_args__ = (
        db.Index('ix_webhooks_status_created', 'status', 'created_at'),
        db.CheckConstraint(
            "status IN ('received','processing','processed','failed')", name='ck_webhooks_status'
        ),
    )


class MemberProfile(SoftDelete, Timestamps, db.Model):
    __tablename__ = 'member_profiles'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    membership_number = db.Column(db.String(40), nullable=False, unique=True)
    phone = db.Column(db.String(30), nullable=True, index=True)
    date_of_birth = db.Column(db.Date, nullable=True)
    emergency_contact_name = db.Column(db.String(120), nullable=True)
    emergency_contact_phone = db.Column(db.String(30), nullable=True)
    preferred_branch_id = db.Column(
        db.Integer, db.ForeignKey('branches.id'), nullable=True, index=True
    )
    fitness_goals = db.Column(db.Text, nullable=True)
    photo_url = db.Column(db.String(500), nullable=True)
    user = db.relationship('User', back_populates='member_profile')
    preferred_branch = db.relationship('Branch')


class Trainer(SoftDelete, Timestamps, db.Model):
    __tablename__ = 'trainers'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    branch_id = db.Column(db.Integer, db.ForeignKey('branches.id'), nullable=True, index=True)
    bio = db.Column(db.Text, nullable=True)
    certifications = db.Column(db.JSON, nullable=True)
    specialties = db.Column(db.JSON, nullable=True)
    status = db.Column(
        db.String(20), nullable=False, default='active', server_default='active', index=True
    )
    user = db.relationship('User', back_populates='trainer_profile')
    branch = db.relationship('Branch')
    availability = db.relationship(
        'TrainerAvailability', back_populates='trainer', cascade='all, delete-orphan'
    )
    __table_args__ = (
        db.CheckConstraint("status IN ('active','inactive')", name='ck_trainers_status'),
    )


class TrainerAvailability(Timestamps, db.Model):
    __tablename__ = 'trainer_availability'
    id = db.Column(db.Integer, primary_key=True)
    trainer_id = db.Column(db.Integer, db.ForeignKey('trainers.id'), nullable=False, index=True)
    weekday = db.Column(db.Integer, nullable=False)
    start_time = db.Column(db.Time, nullable=False)
    end_time = db.Column(db.Time, nullable=False)
    trainer = db.relationship('Trainer', back_populates='availability')
    __table_args__ = (
        db.CheckConstraint('weekday >= 0 AND weekday <= 6', name='ck_trainer_availability_day'),
        db.CheckConstraint('end_time > start_time', name='ck_trainer_availability_times'),
        db.UniqueConstraint(
            'trainer_id', 'weekday', 'start_time', 'end_time', name='uq_trainer_availability_slot'
        ),
        db.Index('ix_trainer_availability_day', 'trainer_id', 'weekday'),
    )


class Invoice(Timestamps, db.Model):
    __tablename__ = 'invoices'
    id = db.Column(db.Integer, primary_key=True)
    invoice_number = db.Column(db.String(80), nullable=False, unique=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    membership_id = db.Column(
        db.Integer, db.ForeignKey('memberships.id'), nullable=True, index=True
    )
    amount_kobo = db.Column(db.Integer, nullable=False)
    currency = db.Column(db.String(3), nullable=False, default='NGN', server_default='NGN')
    status = db.Column(db.String(20), nullable=False, default='draft', server_default='draft')
    issued_at = db.Column(db.DateTime, nullable=True)
    due_at = db.Column(db.DateTime, nullable=True)
    paid_at = db.Column(db.DateTime, nullable=True)
    line_items = db.Column(db.JSON, nullable=True)
    user = db.relationship('User')
    membership = db.relationship('Membership')
    payments = db.relationship('Payment', back_populates='invoice', passive_deletes='all')
    __table_args__ = (
        db.CheckConstraint('amount_kobo >= 0', name='ck_invoices_amount'),
        db.CheckConstraint(
            'due_at IS NULL OR issued_at IS NULL OR due_at >= issued_at', name='ck_invoices_dates'
        ),
        db.CheckConstraint(
            "status IN ('draft','issued','paid','void','overdue')", name='ck_invoices_status'
        ),
        db.Index('ix_invoices_status_due', 'status', 'due_at'),
    )


class PersonalTrainingSession(Timestamps, db.Model):
    __tablename__ = 'personal_training_sessions'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    trainer_id = db.Column(db.Integer, db.ForeignKey('trainers.id'), nullable=False, index=True)
    branch_id = db.Column(db.Integer, db.ForeignKey('branches.id'), nullable=False, index=True)
    start_time = db.Column(db.DateTime, nullable=False)
    end_time = db.Column(db.DateTime, nullable=False)
    status = db.Column(
        db.String(20), nullable=False, default='scheduled', server_default='scheduled'
    )
    notes = db.Column(db.Text, nullable=True)
    user = db.relationship('User')
    trainer = db.relationship('Trainer')
    branch = db.relationship('Branch')
    __table_args__ = (
        db.CheckConstraint('end_time > start_time', name='ck_pt_times'),
        db.CheckConstraint(
            "status IN ('scheduled','completed','cancelled','no_show')", name='ck_pt_status'
        ),
        db.Index('ix_pt_trainer_start', 'trainer_id', 'start_time'),
        db.Index('ix_pt_user_start', 'user_id', 'start_time'),
    )


class GuestPass(Timestamps, db.Model):
    __tablename__ = 'guest_passes'
    id = db.Column(db.Integer, primary_key=True)
    membership_id = db.Column(
        db.Integer, db.ForeignKey('memberships.id'), nullable=False, index=True
    )
    branch_id = db.Column(db.Integer, db.ForeignKey('branches.id'), nullable=False, index=True)
    guest_name = db.Column(db.String(120), nullable=False)
    guest_phone = db.Column(db.String(30), nullable=True)
    token_hash = db.Column(db.String(64), nullable=False, unique=True)
    token_ciphertext = db.Column(db.String(500), nullable=True)
    valid_from = db.Column(db.DateTime, nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    used_at = db.Column(db.DateTime, nullable=True)
    status = db.Column(db.String(20), nullable=False, default='issued', server_default='issued')
    membership = db.relationship('Membership')
    branch = db.relationship('Branch')
    __table_args__ = (
        db.CheckConstraint('expires_at > valid_from', name='ck_guest_pass_dates'),
        db.CheckConstraint(
            "status IN ('issued','used','expired','revoked')", name='ck_guest_pass_status'
        ),
        db.Index('ix_guest_passes_membership_status', 'membership_id', 'status'),
    )


class FreezeRequest(Timestamps, db.Model):
    __tablename__ = 'freeze_requests'
    id = db.Column(db.Integer, primary_key=True)
    membership_id = db.Column(
        db.Integer, db.ForeignKey('memberships.id'), nullable=False, index=True
    )
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    reason = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(20), nullable=False, default='pending', server_default='pending')
    reviewed_by_user_id = db.Column(
        db.Integer, db.ForeignKey('users.id'), nullable=True, index=True
    )
    reviewed_at = db.Column(db.DateTime, nullable=True)
    review_notes = db.Column(db.Text, nullable=True)
    membership = db.relationship('Membership')
    reviewer = db.relationship('User')
    __table_args__ = (
        db.CheckConstraint('end_date >= start_date', name='ck_freeze_dates'),
        db.CheckConstraint(
            "status IN ('pending','approved','rejected','cancelled')", name='ck_freeze_status'
        ),
        db.Index('ix_freeze_membership_status', 'membership_id', 'status'),
    )


# Preserve imports used by existing services while using the canonical table names.
ClassBooking = Booking


class AuthSession(db.Model):
    __tablename__ = 'auth_sessions'
    id = db.Column(db.String(36), primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    expires_at = db.Column(db.DateTime, nullable=False)
    revoked = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())


class PasswordReset(db.Model):
    __tablename__ = 'password_resets'
    token_hash = db.Column(db.String(64), primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    expires_at = db.Column(db.DateTime, nullable=False)
    used = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())


class AuthThrottle(db.Model):
    __tablename__ = 'auth_throttles'
    key = db.Column(db.String(64), primary_key=True)
    attempts = db.Column(db.Integer, nullable=False, default=0)
    expires_at = db.Column(db.DateTime, nullable=False, index=True)
