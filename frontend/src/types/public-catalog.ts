export type PublicBranch = {
  id: number
  name: string
  city: string
  state: string | null
  country_code: string
  address: string | null
  phone: string | null
  opening_hours: Record<string, string>
  facilities: string[]
}

export type PublicPlan = {
  id: number
  name: string
  price_kobo: number
  joining_fee_kobo: number
  duration_days: number
  booking_limit_per_week: number
  guest_passes_per_month: number
  freeze_enabled: boolean
  class_access: boolean
  all_day_access: boolean
  branch_scope: string
  branch_ids: number[]
}

export type PublicClass = {
  id: number
  title: string
  trainer_name: string
  branch_id: number
  branch_name: string
  start_time: string
  end_time: string | null
  capacity: number
}

export type PublicTrainer = {
  id: number
  name: string
  branch_id: number | null
  branch_name: string | null
  bio: string | null
  certifications: string[]
  specialties: string[]
  availability: Array<{
    weekday: number
    start_time: string
    end_time: string
  }>
}

export type PublicCatalog = {
  branches: PublicBranch[]
  plans: PublicPlan[]
  classes: PublicClass[]
  trainers: PublicTrainer[]
}

export type BranchDetail = PublicBranch & Omit<PublicCatalog, 'branches'>
