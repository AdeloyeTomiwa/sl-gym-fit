from marshmallow import EXCLUDE, Schema, fields, validate


class MemberDirectoryQuerySchema(Schema):
    class Meta:
        unknown = EXCLUDE

    page = fields.Integer(load_default=1, validate=validate.Range(min=1))
    per_page = fields.Integer(load_default=20, validate=validate.Range(min=1, max=100))
    search = fields.String(load_default='', validate=validate.Length(max=120))
    account_status = fields.String(
        load_default='all', validate=validate.OneOf(['all', 'active', 'suspended'])
    )
    branch_id = fields.Integer(allow_none=True, load_default=None, validate=validate.Range(min=1))
