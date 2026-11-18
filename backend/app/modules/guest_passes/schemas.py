from marshmallow import Schema, fields, validate


class GuestPassCreateSchema(Schema):
    branch_id = fields.Integer(required=True, strict=True)
    guest_name = fields.String(required=True, validate=validate.Length(min=2, max=120))
    guest_phone = fields.String(
        allow_none=True, validate=validate.Length(min=7, max=30), load_default=None
    )
    valid_date = fields.Date(required=True)


class GuestPassUseSchema(Schema):
    branch_id = fields.Integer(required=True, strict=True)
    token = fields.String(required=True, validate=validate.Length(min=20, max=200))
