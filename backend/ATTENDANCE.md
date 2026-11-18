# Attendance

Phase 13 adds backend-controlled gym visits. A member can check in only when the account exists, an active membership is available, the membership is not suspended or frozen, the plan permits the selected branch, the branch is active and open, and the previous visit satisfies the configured cooldown.

## Member flow

- `POST /api/v1/attendance/check-in` accepts `branch_id` for the signed-in member.
- `POST /api/v1/attendance/<id>/check-out` closes an owned open visit.
- `GET /api/v1/attendance/me` returns the member's visit history.

## Staff flow

- `POST /api/v1/admin/attendance/check-in` accepts `user_id` and `branch_id` for manual check-in.
- `GET /api/v1/admin/attendance` returns a branch's visits for one Lagos calendar date.
- `GET /api/v1/admin/attendance/report` returns daily visit and unique-member totals for a date range.

Branch managers are restricted to their assigned branch. Super administrators can select any active branch. Existing class attendance remains available at `POST /api/v1/attendance/class-check-in`.

`ATTENDANCE_COOLDOWN_MINUTES` controls the delay after checkout before another gym check-in and defaults to 60 minutes. Opening-hour validation accepts the formats already used by branch administration and evaluates them in Lagos time.
