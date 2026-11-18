import smtplib
from email.message import EmailMessage

from flask import current_app


def _message(sender: str, recipient: str, subject: str, body: str) -> EmailMessage:
    message = EmailMessage()
    message['From'] = sender
    message['To'] = recipient
    message['Subject'] = subject.replace('\r', ' ').replace('\n', ' ')
    message.set_content(body)
    return message


def send_emails(deliveries: list[tuple[str, str, str]]) -> list[bool]:
    """Deliver multiple messages over one authenticated SMTP connection."""
    username = current_app.config.get('SMTP_USERNAME', '')
    password = current_app.config.get('SMTP_PASSWORD', '')
    sender = current_app.config.get('SMTP_SENDER', '') or username
    results = [False] * len(deliveries)
    if not deliveries or not username or not password or not sender:
        return results

    try:
        smtp_class = smtplib.SMTP_SSL if current_app.config['SMTP_PORT'] == 465 else smtplib.SMTP
        with smtp_class(
            current_app.config['SMTP_HOST'], current_app.config['SMTP_PORT'], timeout=10
        ) as smtp:
            if current_app.config['SMTP_PORT'] != 465:
                smtp.starttls()
            smtp.login(username, password)
            for index, (recipient, subject, body) in enumerate(deliveries):
                if not recipient:
                    continue
                try:
                    smtp.send_message(_message(sender, recipient, subject, body))
                    results[index] = True
                except (OSError, smtplib.SMTPException):
                    current_app.logger.exception('Email delivery failed for one recipient')
    except (OSError, smtplib.SMTPException):
        current_app.logger.exception('SMTP connection or authentication failed')
    return results


def send_email(recipient: str, subject: str, body: str) -> bool:
    return send_emails([(recipient, subject, body)])[0]


def send_security_email(recipient: str, subject: str, body: str) -> bool:
    """Backward-compatible entry point for administrator security alerts."""
    return send_email(recipient, subject, body)
