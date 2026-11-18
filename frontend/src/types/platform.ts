export type PlatformOverview = {
  generated_at: string
  period: { month_start: string; currency: string }
  metrics: {
    total_members: number
    active_memberships: number
    expired_memberships: number
    new_members: number
    revenue_kobo: number
    monthly_revenue_kobo: number
    attendance_today: number
    attendance_this_month: number
    upcoming_classes: number
    pending_freeze_requests: number
    payment_failures: number
  }
  branches: Array<{
    id: number
    name: string
    city: string
    status: string
    active_members: number
    attendance_this_month: number
    monthly_revenue_kobo: number
    upcoming_classes: number
  }>
  upcoming_classes: Array<{
    id: number
    title: string
    branch_name: string
    start_time: string
    capacity: number
    confirmed: number
    waitlisted: number
  }>
  recent_members: Array<{
    id: number
    name: string
    email: string
    plan_name: string | null
    membership_status: string
    last_check_in: string | null
    joined_at: string
  }>
  revenue_trend: Array<{ month: string; amount_kobo: number }>
}
