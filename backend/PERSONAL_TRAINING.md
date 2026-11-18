# Trainers and Personal Training

Phase 14 provides database-backed trainer profiles, weekly availability and personal-training bookings.

## Trainer workspace

- `GET /api/v1/trainer/profile` returns the signed-in trainer's profile and weekly availability.
- `PUT /api/v1/trainer/profile` updates biography, specialties and certifications.
- `PUT /api/v1/trainer/availability` replaces the trainer's weekly availability. Weekdays use Monday `0` through Sunday `6`; invalid and overlapping slots are rejected.
- `GET /api/v1/personal-training/sessions` returns the trainer's member schedule.

## Member booking

- `GET /api/v1/personal-training/sessions` returns the signed-in member's booking history and current trainer relationships.
- `POST /api/v1/personal-training/sessions` books a future session.
- `DELETE /api/v1/personal-training/sessions/<id>` cancels a scheduled future session.

Booking is allowed only when the member has an active, non-frozen membership that permits the branch; the trainer and account are active; the trainer is assigned to the selected branch; the requested Lagos time fits a published availability slot; and neither the member nor trainer has an overlapping scheduled session. Members and trainers may cancel only their own linked sessions. Branch managers are restricted to their assigned branch.

The public catalog includes trainer biographies, branch assignments, specialties, certifications and availability. Paystack is not involved because the current bootcamp scope does not define separate personal-training pricing.
