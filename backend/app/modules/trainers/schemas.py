from marshmallow import Schema, fields, validate


class TrainerProfileSchema(Schema):
    bio = fields.String(allow_none=True, validate=validate.Length(max=4000))
    specialties = fields.List(fields.String(validate=validate.Length(min=2, max=80)))
    certifications = fields.List(fields.String(validate=validate.Length(min=2, max=120)))


class AvailabilitySlotSchema(Schema):
    weekday = fields.Integer(required=True, strict=True, validate=validate.Range(min=0, max=6))
    start_time = fields.Time(required=True)
    end_time = fields.Time(required=True)


class AvailabilitySchema(Schema):
    slots = fields.List(
        fields.Nested(AvailabilitySlotSchema), required=True, validate=validate.Length(max=30)
    )
