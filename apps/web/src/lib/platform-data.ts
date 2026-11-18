export type MembershipPlan = {
  id: string;
  name: string;
  cadence: "daily" | "monthly" | "quarterly" | "annual" | "corporate";
  priceNgn: number;
  access: string[];
  perks: string[];
  popular?: boolean;
};

export type GymBranch = {
  id: string;
  name: string;
  city: string;
  address: string;
  occupancyPercent: number;
  members: number;
  monthlyRevenueNgn: number;
  trainersOnShift: number;
  openingHours: string;
};

export type Trainer = {
  id: string;
  name: string;
  specialty: string;
  branchId: string;
  clientsToday: number;
  utilizationPercent: number;
  bio: string;
};

export type MemberSnapshot = {
  active: number;
  suspended: number;
  expiringThisWeek: number;
  pendingOnboarding: number;
};

export type BillingSnapshot = {
  collectedNgn: number;
  outstandingNgn: number;
  failedRenewals: number;
  transferReconciliationPending: number;
};

export type Incident = {
  id: string;
  branchId: string;
  title: string;
  severity: "low" | "medium" | "high";
  owner: string;
  status: "open" | "watching" | "resolved";
};

export type ActivityFeedItem = {
  id: string;
  time: string;
  actor: string;
  action: string;
  branchId?: string;
};

export type Member = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  homeBranchId: string;
  planId: string;
  status: "active" | "pending" | "frozen" | "expired";
  joinDate: string;
  renewalDate: string;
  paymentMethod: "cash" | "transfer" | "card" | "corporate";
  checkInsThisMonth: number;
};

export type FitnessClass = {
  id: string;
  name: string;
  branchId: string;
  coachId: string;
  startTime: string;
  durationMinutes: number;
  capacity: number;
  booked: number;
  level: "beginner" | "mixed" | "advanced";
};

export type ClassBooking = {
  id: string;
  classId: string;
  memberId: string;
  status: "booked" | "waitlist" | "checked-in" | "cancelled";
};

export type PersonalTrainingPackage = {
  id: string;
  trainerId: string;
  title: string;
  sessions: number;
  priceNgn: number;
  focus: string;
};

export type GuestPass = {
  id: string;
  memberId: string;
  guestName: string;
  branchId: string;
  visitDate: string;
  status: "scheduled" | "used" | "expired";
};

export type MembershipFreeze = {
  id: string;
  memberId: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: "requested" | "approved" | "completed";
};

export type Renewal = {
  id: string;
  memberId: string;
  planId: string;
  dueDate: string;
  amountNgn: number;
  status: "due" | "paid" | "failed";
};

export type NotificationItem = {
  id: string;
  channel: "sms" | "email" | "push";
  recipient: string;
  purpose: string;
  status: "queued" | "sent" | "failed";
};

export type PaymentRecord = {
  id: string;
  memberId: string;
  amountNgn: number;
  method: "cash" | "transfer" | "card" | "corporate";
  status: "paid" | "pending" | "failed";
  date: string;
};

export type ReportCard = {
  id: string;
  title: string;
  metric: string;
  change: string;
  detail: string;
};

export type AuditLogEntry = {
  id: string;
  actor: string;
  role: string;
  event: string;
  timestamp: string;
  context: string;
};

export type RoleAccess = {
  role: string;
  privileges: string[];
};

export type PlatformOverview = {
  generatedAt: string;
  memberSnapshot: MemberSnapshot;
  billingSnapshot: BillingSnapshot;
  plans: MembershipPlan[];
  branches: GymBranch[];
  trainers: Trainer[];
  members: Member[];
  classes: FitnessClass[];
  classBookings: ClassBooking[];
  personalTrainingPackages: PersonalTrainingPackage[];
  guestPasses: GuestPass[];
  freezes: MembershipFreeze[];
  renewals: Renewal[];
  notifications: NotificationItem[];
  payments: PaymentRecord[];
  reports: ReportCard[];
  auditLogs: AuditLogEntry[];
  roles: RoleAccess[];
  incidents: Incident[];
  activityFeed: ActivityFeedItem[];
};

const plans: MembershipPlan[] = [
  {
    id: "plan-starter-monthly",
    name: "Starter Monthly",
    cadence: "monthly",
    priceNgn: 35000,
    access: ["Gym floor", "Locker access", "1 fitness assessment"],
    perks: ["One branch access", "Standard support"],
  },
  {
    id: "plan-performance-quarterly",
    name: "Performance Quarterly",
    cadence: "quarterly",
    priceNgn: 96000,
    access: ["Gym floor", "Group classes", "Nutrition consult"],
    perks: ["Priority booking", "Body composition review"],
    popular: true,
  },
  {
    id: "plan-exec-corporate",
    name: "Executive Corporate",
    cadence: "corporate",
    priceNgn: 425000,
    access: ["Multi-branch access", "Dedicated account manager", "Monthly reporting"],
    perks: ["Team wellness dashboard", "Corporate guest passes"],
  },
];

const branches: GymBranch[] = [
  {
    id: "branch-ikeja",
    name: "Ikeja Flagship",
    city: "Lagos",
    address: "12 Allen Avenue, Ikeja",
    occupancyPercent: 78,
    members: 842,
    monthlyRevenueNgn: 6840000,
    trainersOnShift: 11,
    openingHours: "Mon-Sat, 5:30am - 10:00pm",
  },
  {
    id: "branch-lekki",
    name: "Lekki Phase 1",
    city: "Lagos",
    address: "4 Admiralty Way, Lekki Phase 1",
    occupancyPercent: 84,
    members: 691,
    monthlyRevenueNgn: 5930000,
    trainersOnShift: 8,
    openingHours: "Mon-Sun, 6:00am - 10:00pm",
  },
  {
    id: "branch-abuja",
    name: "Wuse II Hub",
    city: "Abuja",
    address: "18 Aminu Kano Crescent, Wuse II",
    occupancyPercent: 66,
    members: 514,
    monthlyRevenueNgn: 4620000,
    trainersOnShift: 6,
    openingHours: "Mon-Sat, 5:30am - 9:30pm",
  },
];

const trainers: Trainer[] = [
  {
    id: "trainer-1",
    name: "Aisha Bello",
    specialty: "Strength and conditioning",
    branchId: "branch-ikeja",
    clientsToday: 9,
    utilizationPercent: 88,
    bio: "Builds structured performance programs for members moving from general fitness to athletic development.",
  },
  {
    id: "trainer-2",
    name: "Tunde Ogunleye",
    specialty: "Weight loss coaching",
    branchId: "branch-lekki",
    clientsToday: 7,
    utilizationPercent: 74,
    bio: "Leads sustainable fat-loss coaching using habit-based nutrition and progressive floor sessions.",
  },
  {
    id: "trainer-3",
    name: "Mariam Danjuma",
    specialty: "Mobility and rehab",
    branchId: "branch-abuja",
    clientsToday: 6,
    utilizationPercent: 69,
    bio: "Supports post-injury mobility, posture correction, and return-to-training programs.",
  },
];

const incidents: Incident[] = [
  {
    id: "incident-1",
    branchId: "branch-ikeja",
    title: "Treadmill lane 4 service request overdue",
    severity: "medium",
    owner: "Facilities desk",
    status: "watching",
  },
  {
    id: "incident-2",
    branchId: "branch-lekki",
    title: "Five transfer payments awaiting finance confirmation",
    severity: "high",
    owner: "Finance operations",
    status: "open",
  },
  {
    id: "incident-3",
    branchId: "branch-abuja",
    title: "Spin class capacity exceeded for evening session",
    severity: "low",
    owner: "Branch manager",
    status: "watching",
  },
];

const activityFeed: ActivityFeedItem[] = [
  {
    id: "activity-1",
    time: "08:05",
    actor: "Front desk",
    action: "34 members checked in during the first hour.",
    branchId: "branch-ikeja",
  },
  {
    id: "activity-2",
    time: "09:10",
    actor: "Finance bot",
    action: "Auto-renewed 18 monthly memberships by transfer confirmation.",
  },
  {
    id: "activity-3",
    time: "10:25",
    actor: "Operations lead",
    action: "Reassigned 2 trainers to cover a high-demand HIIT block.",
    branchId: "branch-lekki",
  },
];

const members: Member[] = [
  {
    id: "member-1",
    fullName: "Chioma Ezenwa",
    phone: "+234 803 555 0142",
    email: "chioma.ezenwa@example.com",
    homeBranchId: "branch-ikeja",
    planId: "plan-performance-quarterly",
    status: "active",
    joinDate: "2026-01-15",
    renewalDate: "2026-10-15",
    paymentMethod: "transfer",
    checkInsThisMonth: 16,
  },
  {
    id: "member-2",
    fullName: "Samuel Adeyemi",
    phone: "+234 805 119 8830",
    email: "samuel.adeyemi@example.com",
    homeBranchId: "branch-lekki",
    planId: "plan-starter-monthly",
    status: "pending",
    joinDate: "2026-09-10",
    renewalDate: "2026-10-10",
    paymentMethod: "card",
    checkInsThisMonth: 3,
  },
  {
    id: "member-3",
    fullName: "Fatima Ibrahim",
    phone: "+234 802 445 1010",
    email: "fatima.ibrahim@example.com",
    homeBranchId: "branch-abuja",
    planId: "plan-exec-corporate",
    status: "active",
    joinDate: "2025-11-04",
    renewalDate: "2026-11-04",
    paymentMethod: "corporate",
    checkInsThisMonth: 12,
  },
  {
    id: "member-4",
    fullName: "Ifeanyi Nwosu",
    phone: "+234 808 770 9981",
    email: "ifeanyi.nwosu@example.com",
    homeBranchId: "branch-ikeja",
    planId: "plan-starter-monthly",
    status: "frozen",
    joinDate: "2026-04-08",
    renewalDate: "2026-09-30",
    paymentMethod: "cash",
    checkInsThisMonth: 4,
  },
];

const classes: FitnessClass[] = [
  {
    id: "class-1",
    name: "Morning Burn HIIT",
    branchId: "branch-ikeja",
    coachId: "trainer-1",
    startTime: "2026-09-15T06:15:00+01:00",
    durationMinutes: 50,
    capacity: 24,
    booked: 21,
    level: "mixed",
  },
  {
    id: "class-2",
    name: "Core and Mobility",
    branchId: "branch-abuja",
    coachId: "trainer-3",
    startTime: "2026-09-15T18:00:00+01:00",
    durationMinutes: 45,
    capacity: 18,
    booked: 14,
    level: "beginner",
  },
  {
    id: "class-3",
    name: "Power Lifting Lab",
    branchId: "branch-lekki",
    coachId: "trainer-2",
    startTime: "2026-09-15T19:00:00+01:00",
    durationMinutes: 60,
    capacity: 16,
    booked: 16,
    level: "advanced",
  },
];

const classBookings: ClassBooking[] = [
  { id: "booking-1", classId: "class-1", memberId: "member-1", status: "booked" },
  { id: "booking-2", classId: "class-2", memberId: "member-3", status: "checked-in" },
  { id: "booking-3", classId: "class-3", memberId: "member-2", status: "waitlist" },
];

const personalTrainingPackages: PersonalTrainingPackage[] = [
  {
    id: "pt-1",
    trainerId: "trainer-1",
    title: "8-session performance reset",
    sessions: 8,
    priceNgn: 120000,
    focus: "Strength base, movement screening, and recovery routine",
  },
  {
    id: "pt-2",
    trainerId: "trainer-2",
    title: "12-session transformation block",
    sessions: 12,
    priceNgn: 165000,
    focus: "Body recomposition and accountability coaching",
  },
  {
    id: "pt-3",
    trainerId: "trainer-3",
    title: "6-session posture and mobility plan",
    sessions: 6,
    priceNgn: 90000,
    focus: "Mobility restoration and desk-worker recovery",
  },
];

const guestPasses: GuestPass[] = [
  {
    id: "guest-1",
    memberId: "member-1",
    guestName: "Kelechi Opara",
    branchId: "branch-ikeja",
    visitDate: "2026-09-17",
    status: "scheduled",
  },
  {
    id: "guest-2",
    memberId: "member-3",
    guestName: "Lilian Yusuf",
    branchId: "branch-abuja",
    visitDate: "2026-09-11",
    status: "used",
  },
];

const freezes: MembershipFreeze[] = [
  {
    id: "freeze-1",
    memberId: "member-4",
    startDate: "2026-09-01",
    endDate: "2026-09-21",
    reason: "Travel schedule",
    status: "approved",
  },
  {
    id: "freeze-2",
    memberId: "member-2",
    startDate: "2026-10-01",
    endDate: "2026-10-14",
    reason: "Medical recovery",
    status: "requested",
  },
];

const renewals: Renewal[] = [
  {
    id: "renewal-1",
    memberId: "member-1",
    planId: "plan-performance-quarterly",
    dueDate: "2026-10-15",
    amountNgn: 96000,
    status: "due",
  },
  {
    id: "renewal-2",
    memberId: "member-2",
    planId: "plan-starter-monthly",
    dueDate: "2026-10-10",
    amountNgn: 35000,
    status: "due",
  },
  {
    id: "renewal-3",
    memberId: "member-4",
    planId: "plan-starter-monthly",
    dueDate: "2026-09-30",
    amountNgn: 35000,
    status: "failed",
  },
];

const notifications: NotificationItem[] = [
  {
    id: "notification-1",
    channel: "sms",
    recipient: "+234 803 555 0142",
    purpose: "Renewal reminder",
    status: "sent",
  },
  {
    id: "notification-2",
    channel: "email",
    recipient: "samuel.adeyemi@example.com",
    purpose: "Onboarding documents request",
    status: "queued",
  },
  {
    id: "notification-3",
    channel: "push",
    recipient: "Fatima Ibrahim",
    purpose: "Class booking confirmation",
    status: "sent",
  },
];

const payments: PaymentRecord[] = [
  {
    id: "payment-1",
    memberId: "member-1",
    amountNgn: 96000,
    method: "transfer",
    status: "paid",
    date: "2026-07-15",
  },
  {
    id: "payment-2",
    memberId: "member-2",
    amountNgn: 35000,
    method: "card",
    status: "pending",
    date: "2026-09-10",
  },
  {
    id: "payment-3",
    memberId: "member-4",
    amountNgn: 35000,
    method: "cash",
    status: "failed",
    date: "2026-08-31",
  },
];

const reports: ReportCard[] = [
  {
    id: "report-1",
    title: "Monthly collections",
    metric: "N18.4M",
    change: "+14.2%",
    detail: "Collections increased on transfer confirmations and corporate renewals.",
  },
  {
    id: "report-2",
    title: "Class utilization",
    metric: "86%",
    change: "+6 pts",
    detail: "Evening group classes at Lekki and Ikeja are nearing consistent sell-out.",
  },
  {
    id: "report-3",
    title: "Retention risk",
    metric: "134 due",
    change: "17 failed",
    detail: "Members with low attendance and pending renewals are concentrated in starter plans.",
  },
];

const auditLogs: AuditLogEntry[] = [
  {
    id: "audit-1",
    actor: "Ada Nnamani",
    role: "Finance manager",
    event: "Marked transfer batch as reconciled",
    timestamp: "2026-09-14T09:04:00+01:00",
    context: "Lekki branch transfer queue",
  },
  {
    id: "audit-2",
    actor: "Desk supervisor",
    role: "Front desk",
    event: "Approved guest pass visit",
    timestamp: "2026-09-14T10:12:00+01:00",
    context: "Ikeja member referral check-in",
  },
  {
    id: "audit-3",
    actor: "Operations lead",
    role: "Operations",
    event: "Changed class capacity from 14 to 16",
    timestamp: "2026-09-14T11:02:00+01:00",
    context: "Lekki Power Lifting Lab",
  },
];

const roles: RoleAccess[] = [
  {
    role: "Owner",
    privileges: ["Branch analytics", "Finance approvals", "Role assignment", "Audit visibility"],
  },
  {
    role: "Front desk",
    privileges: ["Member onboarding", "Check-ins", "Guest passes", "Freeze requests"],
  },
  {
    role: "Finance manager",
    privileges: ["Payment reconciliation", "Renewals", "Revenue reports", "Invoice controls"],
  },
  {
    role: "Coach",
    privileges: ["Class rosters", "Attendance", "Training notes", "Session completion"],
  },
];

export function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getPlatformOverview(): PlatformOverview {
  return {
    generatedAt: "2026-09-14T10:00:00.000Z",
    memberSnapshot: {
      active: 2480,
      suspended: 76,
      expiringThisWeek: 134,
      pendingOnboarding: 29,
    },
    billingSnapshot: {
      collectedNgn: 18400000,
      outstandingNgn: 2290000,
      failedRenewals: 17,
      transferReconciliationPending: 11,
    },
    plans,
    branches,
    trainers,
    members,
    classes,
    classBookings,
    personalTrainingPackages,
    guestPasses,
    freezes,
    renewals,
    notifications,
    payments,
    reports,
    auditLogs,
    roles,
    incidents,
    activityFeed,
  };
}

export function getBranchName(branchId: string) {
  return branches.find((branch) => branch.id === branchId)?.name ?? branchId;
}

export function getPlanName(planId: string) {
  return plans.find((plan) => plan.id === planId)?.name ?? planId;
}

export function getMemberName(memberId: string) {
  return members.find((member) => member.id === memberId)?.fullName ?? memberId;
}

export function getTrainerName(trainerId: string) {
  return trainers.find((trainer) => trainer.id === trainerId)?.name ?? trainerId;
}