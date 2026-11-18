import hashlib
import hmac
from uuid import uuid4

import requests
from flask import current_app


class PaystackClient:
    base_url = 'https://api.paystack.co'

    def __init__(self) -> None:
        self.secret_key = current_app.config.get('PAYSTACK_SECRET_KEY', '')

    def _validate_key(self) -> None:
        mode = current_app.config.get('PAYSTACK_MODE', 'test')
        expected_prefix = 'sk_live_' if mode == 'live' else 'sk_test_'
        if not self.secret_key:
            raise RuntimeError('Paystack secret key is not configured')
        if not self.secret_key.startswith(expected_prefix):
            raise RuntimeError(f'Paystack key does not match configured {mode} mode')

    def _headers(self) -> dict[str, str]:
        return {
            'Authorization': f'Bearer {self.secret_key}',
            'Content-Type': 'application/json',
        }

    def initialize_transaction(
        self, email: str, amount_kobo: int, metadata: dict | None = None
    ) -> dict:
        if not current_app.config.get('PAYSTACK_ALLOW_MOCK', False):
            self._validate_key()
        payload = {'email': email, 'amount': amount_kobo, 'metadata': metadata or {}}
        if current_app.config.get('PAYSTACK_MODE', 'test') == 'test':
            channels = current_app.config.get('PAYSTACK_TEST_CHANNELS', ['card'])
            if channels:
                payload['channels'] = channels
        callback_url = current_app.config.get('PAYSTACK_CALLBACK_URL')
        if callback_url:
            payload['callback_url'] = callback_url
        try:
            response = requests.post(
                f'{self.base_url}/transaction/initialize',
                headers=self._headers(),
                json=payload,
                timeout=10,
            )
            response.raise_for_status()
            body = response.json()
            return body.get('data', {})
        except requests.RequestException as exc:
            if not current_app.config.get('PAYSTACK_ALLOW_MOCK', False):
                raise RuntimeError('Unable to initialize Paystack transaction') from exc

            reference = f'mock_{uuid4().hex[:16]}'
            return {
                'reference': reference,
                'access_code': f'access_{uuid4().hex[:10]}',
                'authorization_url': f'https://paystack.mock/authorize/{reference}',
            }

    def verify_transaction(self, reference: str) -> dict:
        if not current_app.config.get('PAYSTACK_ALLOW_MOCK', False):
            self._validate_key()
        try:
            response = requests.get(
                f'{self.base_url}/transaction/verify/{reference}',
                headers=self._headers(),
                timeout=10,
            )
            response.raise_for_status()
            body = response.json()
            return body.get('data', {})
        except requests.RequestException as exc:
            if not current_app.config.get('PAYSTACK_ALLOW_MOCK', False):
                raise RuntimeError('Unable to verify Paystack transaction') from exc

            return {
                'reference': reference,
                'status': 'success',
                'amount': None,
                'currency': 'NGN',
                'metadata': {},
            }

    def refund_transaction(self, reference: str, amount_kobo: int) -> dict:
        if not current_app.config.get('PAYSTACK_ALLOW_MOCK', False):
            self._validate_key()
        try:
            response = requests.post(
                f'{self.base_url}/refund',
                headers=self._headers(),
                json={'transaction': reference, 'amount': amount_kobo},
                timeout=10,
            )
            response.raise_for_status()
            return response.json().get('data', {})
        except requests.RequestException as exc:
            if not current_app.config.get('PAYSTACK_ALLOW_MOCK', False):
                raise RuntimeError('Unable to initiate Paystack refund') from exc
            return {
                'transaction': reference,
                'amount': amount_kobo,
                'status': 'processed',
                'mock': True,
            }


def is_valid_paystack_signature(raw_payload: bytes, signature: str | None) -> bool:
    if signature is None:
        return False

    secret = current_app.config.get('PAYSTACK_WEBHOOK_SECRET', '')
    if not secret:
        return False

    digest = hmac.new(secret.encode('utf-8'), raw_payload, hashlib.sha512).hexdigest()
    return hmac.compare_digest(digest, signature)
