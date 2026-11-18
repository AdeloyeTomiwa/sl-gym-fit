# Member registration journey

Phase 8 implements this flow:

`branch -> eligible plan -> account -> member information -> order review -> Paystack -> server verification -> membership activation -> dashboard`

The public `/join` route loads active branches and plans from `/api/v1/public/catalog`. It carries branch and plan IDs, never prices, into the authenticated part of the order. Account registration creates only a member and signs the user in before profile submission.

Before member information and checkout, the journey provides an editable Paystack receipt email, initially filled from the signed-in account. Flask validates it, stores it on the payment, and sends it when creating the Paystack transaction. Changing this address does not change the member's login email.

## Backend boundaries

| Method | Path | Purpose |
| --- | --- | --- |
| PUT | `/api/v1/member/profile` | Validate and save the current member's information and preferred branch |
| POST | `/api/v1/payments/initialize` | Validate plan/branch/profile and calculate price plus joining fee |
| POST | `/api/v1/payments/verify/<reference>` | Verify ownership and Paystack result, then activate membership |
| GET | `/api/v1/member/dashboard` | Return the current profile, active membership and latest payment |

Payments store the selected home branch. Activation copies it to the membership and calculates `end_date` from the verified plan duration. It is idempotent through the existing payment receipt and active-membership checks. A successful browser payment returns to the configured `PAYSTACK_CALLBACK_URL` (`/payment/verify` locally); membership is never activated from frontend success state alone.

The callback automatically verifies the reference. A paid result opens the dashboard with a success message; pending results remain retryable, and abandoned/failed results explain that membership was not activated. Configure `PAYSTACK_MODE=test` only with an `sk_test_` secret or `PAYSTACK_MODE=live` only with an `sk_live_` secret. The redirect checkout does not use a public key in React. Keep the secret in the ignored `backend/.env` file.

Phone numbers use Nigerian international format (`+234` plus ten digits). Dates of birth must be in the past. The server rejects missing profiles, inactive branches, plan/branch mismatches, profile/order branch mismatches, unverified payments and references owned by another account.
