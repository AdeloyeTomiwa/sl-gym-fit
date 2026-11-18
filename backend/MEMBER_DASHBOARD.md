# Member Dashboard

`GET /api/v1/member/dashboard` returns the signed-in user's own member summary. A valid live session is required; the user id always comes from the authenticated session.

The response combines the active membership and member profile with:

- membership status, branch, validity dates and days remaining;
- total visits, current-month visits and latest check-in;
- the next five confirmed or waitlisted bookings for scheduled classes;
- the latest three payments and the total value of paid transactions;
- the four newest notifications and an unread count.

Repository queries own persistence and aggregation. `member_service.member_dashboard` shapes the response, while the API route only applies authentication and delegates to the service. The endpoint returns empty collections and zero totals for members with no activity.

The React `/dashboard` route renders a mobile-first digital membership card, stacked activity summaries, booking status, payment summary, notifications and quick links. Payment amounts remain sourced from the backend in kobo.

## Member profile picture

Members manage their own profile picture from the dashboard profile panel. `POST /api/v1/members/me/profile-photo` accepts one `photo` file, `GET` returns the authenticated member's current image, and `DELETE` removes it. Uploads are limited by the application request-size setting and accept JPEG, PNG or WebP content whose file signature matches its declared type. The server generates the stored filename; it never trusts the browser filename.

The existing `member_profiles.photo_url` column stores only the opaque server filename. Images are stored beneath `PROFILE_IMAGE_UPLOAD_DIR`, which defaults to the ignored `backend/instance/profile-images` directory. Production deployments must point this setting at a durable mounted volume and include that volume in backup/restore operations.

The image endpoint requires the owning member's authenticated session. If a member has no image, deletes it, or the browser cannot load it, the interface shows a generated initials avatar so the profile identity is never visually blank.
