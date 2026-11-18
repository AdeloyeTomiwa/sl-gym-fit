from collections import Counter
from datetime import datetime, time, timedelta, timezone

from app.repositories import reporting_repository


def platform_overview() -> dict:
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    month_start = datetime(now.year, now.month, 1)
    day_start = datetime.combine(now.date(), time.min)
    return {
        'generated_at': now.isoformat(),
        'period': {'month_start': month_start.date().isoformat(), 'currency': 'NGN'},
        'metrics': reporting_repository.dashboard_totals(now, month_start, day_start),
        'branches': reporting_repository.branch_performance(now, month_start),
        'upcoming_classes': reporting_repository.upcoming_class_performance(now),
        'recent_members': reporting_repository.recent_members(now),
        'revenue_trend': reporting_repository.revenue_trend(now),
    }


REPORTS = {
    'membership',
    'revenue',
    'attendance',
    'class_utilization',
    'branch_performance',
    'trainer_performance',
    'membership_expiry',
    'payment_status',
}

COLUMNS = {
    'membership': [
        ('member', 'Member', 'text'),
        ('plan', 'Plan', 'text'),
        ('branch', 'Branch', 'text'),
        ('status', 'Status', 'status'),
        ('start_date', 'Started', 'date'),
        ('end_date', 'Expires', 'date'),
    ],
    'revenue': [
        ('reference', 'Reference', 'text'),
        ('member', 'Member', 'text'),
        ('branch', 'Branch', 'text'),
        ('status', 'Status', 'status'),
        ('amount_kobo', 'Amount', 'money'),
        ('date', 'Date', 'datetime'),
    ],
    'attendance': [
        ('member', 'Member', 'text'),
        ('branch', 'Branch', 'text'),
        ('method', 'Method', 'text'),
        ('status', 'Status', 'status'),
        ('checked_in_at', 'Checked in', 'datetime'),
        ('checked_out_at', 'Checked out', 'datetime'),
    ],
    'class_utilization': [
        ('class_name', 'Class', 'text'),
        ('branch', 'Branch', 'text'),
        ('trainer', 'Trainer', 'text'),
        ('start_time', 'Start', 'datetime'),
        ('capacity', 'Capacity', 'number'),
        ('booked', 'Booked', 'number'),
        ('attended', 'Attended', 'number'),
        ('utilization_percent', 'Utilization', 'percent'),
    ],
    'branch_performance': [
        ('branch', 'Branch', 'text'),
        ('city', 'City', 'text'),
        ('active_members', 'Active members', 'number'),
        ('attendance', 'Attendance', 'number'),
        ('revenue_kobo', 'Revenue', 'money'),
        ('classes', 'Classes', 'number'),
        ('class_utilization_percent', 'Class utilization', 'percent'),
        ('failed_payments', 'Failed payments', 'number'),
    ],
    'trainer_performance': [
        ('trainer', 'Trainer', 'text'),
        ('branch', 'Branch', 'text'),
        ('status', 'Status', 'status'),
        ('classes', 'Classes', 'number'),
        ('class_attendance', 'Class attendance', 'number'),
        ('sessions', 'PT sessions', 'number'),
        ('completed', 'Completed', 'number'),
        ('cancelled', 'Cancelled', 'number'),
        ('no_show', 'No show', 'number'),
    ],
    'membership_expiry': [
        ('member', 'Member', 'text'),
        ('email', 'Email', 'text'),
        ('plan', 'Plan', 'text'),
        ('branch', 'Branch', 'text'),
        ('status', 'Status', 'status'),
        ('end_date', 'Expiry date', 'date'),
        ('days_remaining', 'Days remaining', 'number'),
    ],
    'payment_status': [
        ('status', 'Payment status', 'status'),
        ('transactions', 'Transactions', 'number'),
        ('amount_kobo', 'Total amount', 'money'),
        ('share_percent', 'Share', 'percent'),
    ],
}


def _columns(report):
    return [{'key': key, 'label': label, 'type': kind} for key, label, kind in COLUMNS[report]]


def _parse_filters(args, forced_branch_id=None):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    try:
        date_from = (
            datetime.fromisoformat(args.get('date_from')).date()
            if args.get('date_from')
            else (now - timedelta(days=29)).date()
        )
        date_to = (
            datetime.fromisoformat(args.get('date_to')).date()
            if args.get('date_to')
            else now.date()
        )
        requested_branch = int(args.get('branch_id')) if args.get('branch_id') else None
        expiry_days = min(365, max(1, int(args.get('expiry_days', 30))))
    except (TypeError, ValueError) as exc:
        raise ValueError('Invalid report filter') from exc
    if date_to < date_from:
        raise ValueError('End date must be on or after start date')
    return {
        'start': datetime.combine(date_from, time.min),
        'end': datetime.combine(date_to + timedelta(days=1), time.min),
        'branch_id': forced_branch_id if forced_branch_id is not None else requested_branch,
        'expiry_days': expiry_days,
    }


def _membership_rows(records):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    return [
        {
            'member': item.user.full_name,
            'plan': item.plan.name,
            'branch': item.home_branch.name if item.home_branch else 'Unassigned',
            'status': 'expired' if item.end_date and item.end_date <= now else item.status,
            'start_date': item.start_date.date().isoformat(),
            'end_date': item.end_date.date().isoformat() if item.end_date else None,
        }
        for item in records
    ]


def _report_rows(report, records, filters):
    if report == 'membership':
        return _membership_rows(records)
    if report == 'revenue':
        return [
            {
                'reference': item.paystack_reference,
                'member': item.user.full_name,
                'branch': item.home_branch.name if item.home_branch else 'Unassigned',
                'status': item.status,
                'amount_kobo': item.amount_kobo,
                'date': item.created_at.isoformat(),
            }
            for item in records
        ]
    if report == 'attendance':
        return [
            {
                'member': item.user.full_name,
                'branch': item.branch.name
                if item.branch
                else (item.gym_class.branch.name if item.gym_class else 'Unassigned'),
                'method': item.method,
                'status': item.status,
                'checked_in_at': item.checked_in_at.isoformat(),
                'checked_out_at': item.checked_out_at.isoformat() if item.checked_out_at else None,
            }
            for item in records
        ]
    if report == 'class_utilization':
        rows = []
        for item in records:
            booked = sum(entry.status in ('confirmed', 'attended') for entry in item.bookings)
            attended = sum(entry.status == 'attended' for entry in item.bookings)
            rows.append(
                {
                    'class_name': item.title,
                    'branch': item.branch.name,
                    'trainer': item.trainer.user.full_name if item.trainer else item.trainer_name,
                    'start_time': item.start_time.isoformat(),
                    'capacity': item.capacity,
                    'booked': booked,
                    'attended': attended,
                    'utilization_percent': round(booked / item.capacity * 100, 1),
                }
            )
        return rows
    if report == 'branch_performance':
        return [
            {
                'branch': item.name,
                'city': item.city,
                **reporting_repository.branch_period_counts(
                    item.id, filters['start'], filters['end']
                ),
            }
            for item in records
        ]
    if report == 'trainer_performance':
        rows = []
        for item in records:
            rows.append(
                {
                    'trainer': item.user.full_name,
                    'branch': item.branch.name if item.branch else 'Unassigned',
                    'status': item.status,
                    **reporting_repository.trainer_class_counts(
                        item.id, filters['start'], filters['end']
                    ),
                    **reporting_repository.trainer_session_counts(
                        item.id, filters['start'], filters['end']
                    ),
                }
            )
        return rows
    if report == 'membership_expiry':
        today = filters['end'].date() - timedelta(days=1)
        cutoff = today + timedelta(days=filters['expiry_days'])
        return [
            {
                'member': item.user.full_name,
                'email': item.user.email,
                'plan': item.plan.name,
                'branch': item.home_branch.name if item.home_branch else 'Unassigned',
                'status': item.status,
                'end_date': item.end_date.date().isoformat(),
                'days_remaining': (item.end_date.date() - today).days,
            }
            for item in records
            if item.end_date
            and today <= item.end_date.date() <= cutoff
            and item.status in ('active', 'frozen', 'suspended')
        ]
    counts = Counter(item.status for item in records)
    total = len(records)
    return [
        {
            'status': status,
            'transactions': count,
            'amount_kobo': sum(item.amount_kobo for item in records if item.status == status),
            'share_percent': round(count / total * 100, 1) if total else 0,
        }
        for status, count in sorted(counts.items())
    ]


def report_dataset(report: str, args, forced_branch_id=None) -> dict:
    if report not in REPORTS:
        raise LookupError('Report not found')
    filters = _parse_filters(args, forced_branch_id)
    records = reporting_repository.report_records(
        report, filters['start'], filters['end'], filters['branch_id']
    )
    rows = _report_rows(report, records, filters)
    summary = {'row_count': len(rows), 'source_record_count': len(records)}
    if report == 'revenue':
        summary['total_revenue_kobo'] = sum(row['amount_kobo'] for row in rows)
    elif report == 'attendance':
        summary['total_visits'] = len(rows)
    elif report == 'class_utilization':
        summary['average_utilization_percent'] = (
            round(sum(row['utilization_percent'] for row in rows) / len(rows), 1) if rows else 0
        )
    elif report == 'branch_performance':
        summary['total_revenue_kobo'] = sum(row['revenue_kobo'] for row in rows)
        summary['total_attendance'] = sum(row['attendance'] for row in rows)
    elif report == 'trainer_performance':
        summary['completed_sessions'] = sum(row['completed'] for row in rows)
    elif report == 'membership_expiry':
        summary['expiring_memberships'] = len(rows)
    elif report == 'payment_status':
        summary['total_amount_kobo'] = sum(row['amount_kobo'] for row in rows)
    return {
        'report': report,
        'generated_at': datetime.now(timezone.utc).isoformat(),
        'filters': {
            'date_from': filters['start'].date().isoformat(),
            'date_to': (filters['end'].date() - timedelta(days=1)).isoformat(),
            'branch_id': filters['branch_id'],
            'expiry_days': filters['expiry_days'],
        },
        'columns': _columns(report),
        'rows': rows,
        'summary': summary,
    }
