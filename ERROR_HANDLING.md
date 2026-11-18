# Error handling

SL Gym&Fit treats loading, success, empty and failure states as part of each important workflow rather than as exceptional UI decoration.

## Backend contract

API failures use an appropriate HTTP status and a JSON object:

```json
{
  "error": "A clear message safe to show to a user.",
  "code": "stable_machine_code",
  "details": {}
}
```

`details` is included for field validation when useful. Authentication, authorization, missing records, conflicts, rate limits, upstream failures and unavailable infrastructure retain distinct status codes. Unexpected exceptions and database failures are logged on the server with the request ID, while the response contains a generic message without exception names, SQL, credentials, stack traces or infrastructure details.

## Frontend contract

- Forms use HTML constraints and backend validation. Backend rules remain authoritative.
- Initial requests show an accessible loading state and terminate in populated, empty or retryable error content.
- Mutations disable or mark the active control as loading to prevent duplicate submissions.
- Successful mutations show a plain-language confirmation and refresh affected server data.
- Empty collections explain what is absent and, where appropriate, how to create the first record.
- Backend `error` messages are displayed when provided. Non-JSON responses, timeouts and network failures use safe plain-language fallbacks from the shared HTTP client.
- A 401 response triggers the session-expired flow. Users are never expected to understand raw status codes or JavaScript/network exception text.

## Review checklist

For every important read or write operation, verify:

1. invalid input is blocked or receives a field-safe validation response;
2. the user can see that work is in progress;
3. success is visible or navigation clearly proves completion;
4. a valid empty result does not look like a broken screen;
5. failure stops loading, explains the problem and offers retry when useful;
6. duplicate submission is prevented while a write is pending;
7. logs retain diagnostic detail while API and browser output omit secrets and stack traces.
