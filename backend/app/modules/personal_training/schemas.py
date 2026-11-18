from marshmallow import Schema, fields, validate


class SessionBookingSchema(Schema):
    trainer_id = fields.Integer(required=True, strict=True)
    branch_id = fields.Integer(required=True, strict=True)
    start_time = fields.DateTime(required=True)
    end_time = fields.DateTime(required=True)
    notes = fields.String(allow_none=True, validate=validate.Length(max=2000))
