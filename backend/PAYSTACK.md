# Paystack payments

Phase 9 uses Paystack's hosted redirect checkout. React receives only the authorization URL and reference; the secret key remains in the ignored backend environment.

## Flow

1. `POST /api/v1/payments/initialize` validates the current user, plan, branch and profile.
2. Flask calculates the plan price plus joining fee from MySQL, sends the amount/email to Paystack, and persists the unique reference, pending payment and issued invoice.
3. Paystack redirects to `/payment/verify?reference=...` and can also send `charge.success` to `/api/v1/webhooks/paystack`.
4. Flask verifies reference, amount, currency and transaction status with Paystack.
5. A successful result marks the payment/invoice paid, activates one membership, calculates expiry, and issues one receipt.

## Endpoints

| Method | Path | Access |
| --- | --- | --- |
| POST | `/payments/initialize` | Signed-in account; server-priced |
| POST | `/payments/verify/<reference>` | Payment owner, finance admin or super admin |
| GET | `/payments/invoice/<reference>` | Payment owner, finance admin or super admin |
| GET | `/payments/receipt/<reference>` | Payment owner, finance admin or super admin |
| POST | `/webhooks/paystack` | Public endpoint with HMAC-SHA512 signature validation |

Webhook events have a unique provider/event key. Duplicate processed or processing events return successfully without delivering value again. Payment references and receipts are unique. Re-verifying a paid payment short-circuits before contacting Paystack and safely completes any missing invoice/membership/receipt state.

Paystack `pending`, `ongoing`, `processing` and `queued` remain pending. `abandoned` and `failed` do not activate membership. Reference, amount or currency mismatches fail the payment. Gateway availability failures return HTTP 502.

Configure `PAYSTACK_MODE`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET`, and `PAYSTACK_CALLBACK_URL` only in ignored environment files or deployment secrets. The local callback works in the browser, but Paystack cannot deliver webhooks to localhost; live webhook acceptance requires a public HTTPS URL configured in the Paystack dashboard.

## Local test checkout

Test mode requires a secret beginning with `sk_test_`; switching the Paystack dashboard toggle does not change the key used by Flask. Set `PAYSTACK_MODE=test`, place the test secret only in `backend/.env`, and restart Flask. `PAYSTACK_TEST_CHANNELS=card` keeps local test checkout on Paystack's deterministic card simulator and avoids waiting for a real bank transfer. Use only card details published in Paystack's official Test Payments documentation.

A checkout created with an `sk_live_` key is a live transaction even if the Paystack dashboard is currently displaying test data. Close any mistaken live checkout and create a new transaction after changing the server key; an existing Paystack transaction cannot be converted between environments.
