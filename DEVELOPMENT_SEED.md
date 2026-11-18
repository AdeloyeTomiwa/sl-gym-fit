# Development seed data

The development seed creates useful, non-personal records in the configured local database. It is repeatable and refuses to run when `APP_ENV=production`.

Run it after migrations:

```powershell
cd backend
..\.venv\Scripts\python.exe -m flask --app manage.py seed-development
```

The records are stored in the same MySQL `sl_gym` database visible through phpMyAdmin at http://localhost:8080.

## Development accounts

All accounts use the deliberately obvious local-only password `DevelopmentOnly123!`.

| Role | Email |
| --- | --- |
| Super administrator | `admin.dev@slgymfit.invalid` |
| Branch manager | `manager.dev@slgymfit.invalid` |
| Trainer | `demo.trainer1@slgymfit.invalid` |
| Member | `member.dev@slgymfit.invalid` |

The `.invalid` domain cannot receive real email. These credentials are demonstration fixtures and must never be reused outside local development or included as production accounts.

## Seeded operations

- Three Nigerian branches with facilities and opening hours
- Three database-priced membership plans and their branch relationships
- Three trainer profiles with availability
- Three scheduled classes
- One active member profile and membership
- One completed sample attendance visit
- One synthetic paid transaction and paid invoice

The transaction uses the obvious reference `DEV-SEED-PAID-001`, contains no Paystack access code and records that it did not come from a provider transaction. It must not be treated as evidence of a real payment.

Re-running the command updates the fixtures to the documented state without creating duplicates. The separate `seed-public-demo` command remains available when only public catalog content is wanted.
