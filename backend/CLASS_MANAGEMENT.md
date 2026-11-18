# Class Management

Class and booking rules are enforced by Flask services and MySQL, independent of frontend route protection.

## Staff scheduling

- `GET /api/v1/classes` returns all classes to super admins, branch-scoped classes to branch managers, and the upcoming schedule with personal booking state to members.
- `POST /api/v1/classes` creates a future class.
- `PATCH /api/v1/classes/<id>` edits title, schedule, branch, trainer, capacity or status.

An assigned trainer must be active. A branch-bound trainer cannot be assigned outside that branch. End time must follow start time, and capacity cannot be reduced below confirmed bookings. Cancelling a class cancels its confirmed and waitlisted bookings. Branch managers can only create or edit classes at their assigned branch.

## Member booking

- `POST /api/v1/classes/book` books the current member.
- `DELETE /api/v1/classes/<id>/booking` cancels the current member's future booking.
- `GET /api/v1/classes/bookings/me` returns booking history.

The service rejects duplicate, past, cancelled, membership-ineligible, branch-ineligible and class-access-ineligible bookings. It synchronizes membership expiry/freeze status before checking access.

Booking locks the class row before counting confirmed places. When capacity is available the booking is confirmed; when full it is waitlisted. Cancelling a confirmed place promotes the oldest waitlisted booking. The unique member/class database constraint remains a final duplicate safeguard, while cancelled bookings may be reused.

Frontend routes:

- `/class-schedule` provides member booking, cancellation, availability and history.
- `/admin/classes` provides scheduling, trainer assignment, capacity and status management.
