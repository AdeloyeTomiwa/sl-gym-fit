export type PlatformMetrics = {
  activeMembers: number
  mrrNgn: number
  averageOccupancyPct: number
  netPromoterScore: number
}

export type BranchSummary = {
  id: string
  name: string
  managerName: string
  currentOccupancyPct: number
  churnRiskMembers: number
}

export type ClassPerformance = {
  classId: string
  className: string
  averageAttendance: number
  waitlist: number
}

export type MemberSnapshot = {
  id: string
  fullName: string
  planName: 'Core' | 'Pro' | 'Elite'
  lastCheckIn: string
  healthTag: 'Stable' | 'Watchlist' | 'Champion'
}

export type RevenuePoint = {
  month: string
  amountNgn: number
}

export type PlatformOverview = {
  metrics: PlatformMetrics
  branches: BranchSummary[]
  classPerformance: ClassPerformance[]
  members: MemberSnapshot[]
  revenueTrend: RevenuePoint[]
}
