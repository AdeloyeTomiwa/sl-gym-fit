import { AuthProvider } from '../features/auth/auth-context'
import { ProtectedRoute } from '../features/auth/protected-route'
import { AuthPage } from '../pages/public/auth-page'
import { AdminLoginPage } from '../pages/admin/admin-login-page'
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AuthenticatedLayout } from '../layouts/authenticated-layout'
import { PlainPublicPage, PublicLayout } from '../layouts/public-layout'
import { LandingPage } from '../pages/public/landing-page'
import { RegistrationPage } from '../pages/public/registration-page'
import { NotFoundPage } from '../pages/not-found-page'

const publicContentPage = <
  T extends keyof typeof import('../pages/public/content-pages'),
>(
  name: T,
) =>
  lazy(() =>
    import('../pages/public/content-pages').then((module) => ({
      default: module[name],
    })),
  )

const AboutPage = publicContentPage('AboutPage')
const BranchDetailPage = publicContentPage('BranchDetailPage')
const BranchDirectoryPage = publicContentPage('BranchDirectoryPage')
const ClassesPage = publicContentPage('ClassesPage')
const ContactPage = publicContentPage('ContactPage')
const FaqPage = publicContentPage('FaqPage')
const PersonalTrainingPage = publicContentPage('PersonalTrainingPage')
const PlansPage = publicContentPage('PlansPage')
const TrainersPage = publicContentPage('TrainersPage')
const PrivacyPolicyPage = lazy(() =>
  import('../pages/public/legal-pages').then((module) => ({
    default: module.PrivacyPolicyPage,
  })),
)
const TermsPage = lazy(() =>
  import('../pages/public/legal-pages').then((module) => ({
    default: module.TermsPage,
  })),
)
const CookiePolicyPage = lazy(() =>
  import('../pages/public/legal-pages').then((module) => ({
    default: module.CookiePolicyPage,
  })),
)
const RefundPolicyPage = lazy(() =>
  import('../pages/public/legal-pages').then((module) => ({
    default: module.RefundPolicyPage,
  })),
)
const RegistrationJourneyPage = lazy(() =>
  import('../pages/public/registration-journey-page').then((module) => ({
    default: module.RegistrationJourneyPage,
  })),
)
const PaymentVerificationPage = lazy(() =>
  import('../pages/public/registration-journey-page').then((module) => ({
    default: module.PaymentVerificationPage,
  })),
)

const AccountPage = lazy(() =>
  import('../pages/member/account-page').then((module) => ({
    default: module.AccountPage,
  })),
)
const MemberProfilePage = lazy(() =>
  import('../pages/member/profile-page').then((module) => ({
    default: module.MemberProfilePage,
  })),
)
const MembershipPage = lazy(() =>
  import('../pages/member/membership-page').then((module) => ({
    default: module.MembershipPage,
  })),
)
const MemberClassesPage = lazy(() =>
  import('../pages/member/classes-page').then((module) => ({
    default: module.MemberClassesPage,
  })),
)
const AttendancePage = lazy(() =>
  import('../pages/member/attendance-page').then((module) => ({
    default: module.AttendancePage,
  })),
)
const MemberPersonalTrainingPage = lazy(() =>
  import('../pages/member/personal-training-page').then((module) => ({
    default: module.MemberPersonalTrainingPage,
  })),
)
const GuestPassesPage = lazy(() =>
  import('../pages/member/guest-passes-page').then((module) => ({
    default: module.GuestPassesPage,
  })),
)
const MembersPage = lazy(() =>
  import('../pages/member/members-page').then((module) => ({
    default: module.MembersPage,
  })),
)
const TrainerWorkspacePage = lazy(() =>
  import('../pages/trainer/trainer-workspace-page').then((module) => ({
    default: module.TrainerWorkspacePage,
  })),
)
const HomePage = lazy(() =>
  import('../pages/public/home-page').then((module) => ({
    default: module.HomePage,
  })),
)
const ClassesAdminPage = lazy(() =>
  import('../pages/admin/classes-page').then((module) => ({
    default: module.ClassesAdminPage,
  })),
)
const AttendanceAdminPage = lazy(() =>
  import('../pages/admin/attendance-page').then((module) => ({
    default: module.AttendanceAdminPage,
  })),
)
const GuestPassAdminPage = lazy(() =>
  import('../pages/admin/guest-passes-page').then((module) => ({
    default: module.GuestPassAdminPage,
  })),
)
const FreezeRequestsAdminPage = lazy(() =>
  import('../pages/admin/freeze-requests-page').then((module) => ({
    default: module.FreezeRequestsAdminPage,
  })),
)
const BillingPage = lazy(() =>
  import('../pages/admin/billing-page').then((module) => ({
    default: module.BillingPage,
  })),
)
const ReportsPage = lazy(() =>
  import('../pages/admin/reports-page').then((module) => ({
    default: module.ReportsPage,
  })),
)
const AnnouncementsPage = lazy(() =>
  import('../pages/admin/announcements-page').then((module) => ({
    default: module.AnnouncementsPage,
  })),
)
const StaffPage = lazy(() =>
  import('../pages/admin/staff-page').then((module) => ({
    default: module.StaffPage,
  })),
)
const AuditLogsPage = lazy(() =>
  import('../pages/admin/audit-logs-page').then((module) => ({
    default: module.AuditLogsPage,
  })),
)
const BranchesPage = lazy(() =>
  import('../pages/admin/branches-page').then((module) => ({
    default: module.BranchesPage,
  })),
)
const PlansAdminPage = lazy(() =>
  import('../pages/admin/plans-page').then((module) => ({
    default: module.PlansAdminPage,
  })),
)

export function AppRoutes() {
  return (
    <AuthProvider>
      <Suspense fallback={<div role="status">Loading page…</div>}>
        <Routes>
          <Route element={<AdminLoginPage />} path="/admin/login" />
          <Route element={<PublicLayout />}>
            <Route element={<LandingPage />} path="/" />
            <Route element={<AboutPage />} path="/about" />
            <Route element={<BranchDirectoryPage />} path="/branches" />
            <Route element={<BranchDetailPage />} path="/branches/:id" />
            <Route element={<PlansPage />} path="/plans" />
            <Route element={<ClassesPage />} path="/classes" />
            <Route element={<TrainersPage />} path="/trainers" />
            <Route
              element={<PersonalTrainingPage />}
              path="/personal-training"
            />
            <Route element={<FaqPage />} path="/faq" />
            <Route element={<ContactPage />} path="/contact" />
            <Route element={<PrivacyPolicyPage />} path="/privacy" />
            <Route element={<TermsPage />} path="/terms" />
            <Route element={<CookiePolicyPage />} path="/cookies" />
            <Route element={<RefundPolicyPage />} path="/refund-policy" />
            <Route
              element={
                <PlainPublicPage>
                  <RegistrationJourneyPage />
                </PlainPublicPage>
              }
              path="/join"
            />
            <Route
              element={
                <PlainPublicPage>
                  <RegistrationPage />
                </PlainPublicPage>
              }
              path="/lead-registration"
            />
            <Route
              element={<AuthPage key="register" mode="register" />}
              path="/register"
            />
            <Route
              element={<AuthPage key="login" mode="login" />}
              path="/login"
            />
            <Route
              element={<AuthPage key="forgot" mode="forgot-password" />}
              path="/forgot-password"
            />
            <Route
              element={<AuthPage key="reset" mode="reset-password" />}
              path="/reset-password"
            />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<AuthenticatedLayout />}>
              <Route element={<AccountPage />} path="/dashboard" />
              <Route element={<ProtectedRoute roles={['member']} />}>
                <Route element={<MemberProfilePage />} path="/profile" />
                <Route element={<MembershipPage />} path="/membership" />
                <Route element={<MemberClassesPage />} path="/class-schedule" />
                <Route element={<AttendancePage />} path="/attendance" />
                <Route
                  element={<MemberPersonalTrainingPage />}
                  path="/personal-training/book"
                />
                <Route element={<GuestPassesPage />} path="/guest-passes" />
              </Route>
              <Route element={<ProtectedRoute roles={['trainer']} />}>
                <Route element={<TrainerWorkspacePage />} path="/trainer" />
              </Route>
              <Route
                element={<PaymentVerificationPage />}
                path="/payment/verify"
              />
              <Route element={<ProtectedRoute roles={['super_admin']} />}>
                <Route element={<HomePage />} path="/operations" />
                <Route element={<PlansAdminPage />} path="/admin/plans" />
                <Route
                  element={<AnnouncementsPage />}
                  path="/admin/announcements"
                />
                <Route element={<AuditLogsPage />} path="/admin/audit-logs" />
                <Route element={<StaffPage />} path="/admin/staff" />
              </Route>
              <Route
                element={
                  <ProtectedRoute roles={['super_admin', 'branch_manager']} />
                }
              >
                <Route element={<MembersPage />} path="/members" />
                <Route element={<BranchesPage />} path="/admin/branches" />
                <Route element={<ClassesAdminPage />} path="/admin/classes" />
                <Route
                  element={<AttendanceAdminPage />}
                  path="/admin/attendance"
                />
                <Route
                  element={<GuestPassAdminPage />}
                  path="/admin/guest-passes"
                />
                <Route
                  element={<FreezeRequestsAdminPage />}
                  path="/admin/freeze-requests"
                />
              </Route>
              <Route
                element={
                  <ProtectedRoute roles={['super_admin', 'finance_admin']} />
                }
              >
                <Route element={<BillingPage />} path="/billing" />
              </Route>
              <Route
                element={
                  <ProtectedRoute
                    roles={['super_admin', 'finance_admin', 'branch_manager']}
                  />
                }
              >
                <Route element={<ReportsPage />} path="/reports" />
              </Route>
            </Route>
          </Route>
          <Route element={<NotFoundPage />} path="*" />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}
