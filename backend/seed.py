from app import create_app
from app.extensions import db
from app.models import Branch, MembershipPlan


def seed() -> None:
    app = create_app()
    with app.app_context():
        if Branch.query.count() == 0:
            db.session.add_all(
                [
                    Branch(name='Lekki Flagship', city='Lagos'),
                    Branch(name='Abuja CBD', city='Abuja'),
                ]
            )
        if MembershipPlan.query.count() == 0:
            db.session.add_all(
                [
                    MembershipPlan(
                        name='Core', price_kobo=120000, duration_days=30, booking_limit_per_week=3
                    ),
                    MembershipPlan(
                        name='Pro', price_kobo=250000, duration_days=30, booking_limit_per_week=6
                    ),
                ]
            )
        db.session.commit()


if __name__ == '__main__':
    seed()
