import click
from flask.cli import with_appcontext

from app.services.notification_service import send_membership_expiry_reminders
from app.services.jobs_service import (
    enqueue_cleanup,
    enqueue_expiry_reminders,
    enqueue_payment_reconciliation,
)


def register_notification_commands(app):
    app.cli.add_command(expiry_reminders)
    app.cli.add_command(queue_expiry_reminders)
    app.cli.add_command(queue_cleanup)
    app.cli.add_command(queue_payment_reconciliation)


@click.command('send-expiry-reminders')
@click.option('--days', default=7, type=click.IntRange(1, 365), show_default=True)
@with_appcontext
def expiry_reminders(days: int):
    """Create one in-app expiry reminder per eligible member per day."""
    count = send_membership_expiry_reminders(days)
    click.echo(f'Created {count} membership expiry reminder(s).')


@click.command('queue-expiry-reminders')
@click.option('--days', default=7, type=click.IntRange(1, 365), show_default=True)
@with_appcontext
def queue_expiry_reminders(days: int):
    """Queue a membership-expiry reminder batch in Redis/RQ."""
    click.echo(f'Queued job {enqueue_expiry_reminders(days)}.')


@click.command('queue-cleanup')
@click.option('--retention-days', default=90, type=click.IntRange(7, 3650), show_default=True)
@with_appcontext
def queue_cleanup(retention_days: int):
    """Queue cleanup of expired auth records and old processed webhooks."""
    click.echo(f'Queued job {enqueue_cleanup(retention_days)}.')


@click.command('queue-payment-reconciliation')
@click.option('--age-minutes', default=5, type=click.IntRange(1, 1440), show_default=True)
@click.option('--limit', default=100, type=click.IntRange(1, 500), show_default=True)
@with_appcontext
def queue_payment_reconciliation(age_minutes: int, limit: int):
    """Queue Paystack verification for older pending payments."""
    click.echo(f'Queued job {enqueue_payment_reconciliation(age_minutes, limit)}.')
