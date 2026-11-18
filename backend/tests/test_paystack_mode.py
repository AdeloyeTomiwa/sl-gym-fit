from app.services.paystack_service import PaystackClient


class Response:
    def raise_for_status(self):
        return None

    def json(self):
        return {'data': {'reference': 'test-reference', 'authorization_url': 'https://example.com'}}


def test_test_mode_checkout_is_card_only(app, monkeypatch):
    captured = {}
    app.config.update(
        PAYSTACK_MODE='test',
        PAYSTACK_SECRET_KEY='sk_test_example',
        PAYSTACK_ALLOW_MOCK=False,
        PAYSTACK_TEST_CHANNELS=['card'],
    )

    def post(_url, **kwargs):
        captured.update(kwargs['json'])
        return Response()

    monkeypatch.setattr('app.services.paystack_service.requests.post', post)
    PaystackClient().initialize_transaction('member@example.com', 9000000)
    assert captured['channels'] == ['card']


def test_live_mode_does_not_force_test_channels(app, monkeypatch):
    captured = {}
    app.config.update(
        PAYSTACK_MODE='live',
        PAYSTACK_SECRET_KEY='sk_live_example',
        PAYSTACK_ALLOW_MOCK=False,
        PAYSTACK_TEST_CHANNELS=['card'],
    )

    def post(_url, **kwargs):
        captured.update(kwargs['json'])
        return Response()

    monkeypatch.setattr('app.services.paystack_service.requests.post', post)
    PaystackClient().initialize_transaction('member@example.com', 9000000)
    assert 'channels' not in captured
