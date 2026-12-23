import { Suspense, lazy, type ComponentType, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, type RouteObject } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { SetupLayout } from '@/layouts/SetupLayout';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { SessionExpiredPage } from '@/pages/SessionExpiredPage';
import { AccessDeniedPage } from '@/pages/AccessDeniedPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PrivacyPage, TermsPage } from '@/pages/LegalPages';
import { WelcomePage } from '@/pages/WelcomePage';
import { PERMISSIONS } from '@/modules/auth/permissions';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { GuestRoute } from '@/routes/GuestRoute';
import { SetupGuard, SetupRoute } from '@/routes/SetupGuard';
import { SubscriptionAccessGuard, PlanOnboardingRoute } from '@/routes/SubscriptionAccessGuard';
import { RoleGuard } from '@/modules/navigation/RoleGuard';
import { FeatureGuard } from '@/modules/billing/FeatureGuard';
import { SuperAdminAuthProvider } from '@/modules/superAdmin/SuperAdminAuthProvider';
import { SuperAdminProtectedRoute } from '@/modules/superAdmin/SuperAdminGuards';
import { SuperAdminLayout } from '@/modules/superAdmin/SuperAdminLayout';
import { RouteErrorPage } from '@/pages/RouteErrorPage';

function lazyPage<T extends ComponentType<object>>(
  factory: () => Promise<{ [key: string]: T }>,
  exportName: string,
) {
  return lazy(async () => {
    const mod = await factory();
    return { default: mod[exportName] as T };
  });
}

const SignupPage = lazyPage(() => import('@/pages/SignupPage'), 'SignupPage');
const VerifyEmailPage = lazyPage(() => import('@/pages/VerifyEmailPage'), 'VerifyEmailPage');
const ForgotPasswordPage = lazyPage(() => import('@/pages/ForgotPasswordPage'), 'ForgotPasswordPage');
const ResetPasswordPage = lazyPage(() => import('@/pages/ResetPasswordPage'), 'ResetPasswordPage');
const SetupPage = lazyPage(() => import('@/pages/SetupPage'), 'SetupPage');
const DashboardPage = lazyPage(() => import('@/pages/DashboardPage'), 'DashboardPage');
const OperationsPage = lazyPage(() => import('@/pages/OperationsPage'), 'OperationsPage');
const CashRegisterPage = lazyPage(() => import('@/pages/CashRegisterPage'), 'CashRegisterPage');
const ReportsPage = lazyPage(() => import('@/pages/ReportsPage'), 'ReportsPage');
const AuditPage = lazyPage(() => import('@/pages/AuditPage'), 'AuditPage');
const NotificationsPage = lazyPage(() => import('@/pages/NotificationsPage'), 'NotificationsPage');
const MembersPage = lazyPage(() => import('@/pages/MembersPage'), 'MembersPage');
const MembershipsPage = lazyPage(() => import('@/pages/MembershipsPage'), 'MembershipsPage');
const SitesPage = lazyPage(() => import('@/pages/SitesPage'), 'SitesPage');
const PaymentsPage = lazyPage(() => import('@/pages/PaymentsPage'), 'PaymentsPage');
const SettingsLayout = lazyPage(() => import('@/pages/settings/SettingsLayout'), 'SettingsLayout');
const SettingsIndexPage = lazyPage(
  () => import('@/pages/settings/SettingsIndexPage'),
  'SettingsIndexPage',
);
const SettingsGeneralPage = lazyPage(
  () => import('@/pages/settings').then((m) => ({ SettingsGeneralPage: m.SettingsGeneralPage })),
  'SettingsGeneralPage',
);
const SettingsOperationalPage = lazyPage(
  () => import('@/pages/settings').then((m) => ({ SettingsOperationalPage: m.SettingsOperationalPage })),
  'SettingsOperationalPage',
);
const SettingsCategoriesPage = lazyPage(
  () => import('@/pages/settings').then((m) => ({ SettingsCategoriesPage: m.SettingsCategoriesPage })),
  'SettingsCategoriesPage',
);
const SettingsRatesPage = lazyPage(
  () => import('@/pages/settings').then((m) => ({ SettingsRatesPage: m.SettingsRatesPage })),
  'SettingsRatesPage',
);
const SettingsPaymentMethodsPage = lazyPage(
  () =>
    import('@/pages/settings').then((m) => ({
      SettingsPaymentMethodsPage: m.SettingsPaymentMethodsPage,
    })),
  'SettingsPaymentMethodsPage',
);
const SettingsCashPage = lazyPage(
  () => import('@/pages/settings').then((m) => ({ SettingsCashPage: m.SettingsCashPage })),
  'SettingsCashPage',
);
const SettingsPrintingPage = lazyPage(
  () => import('@/pages/settings').then((m) => ({ SettingsPrintingPage: m.SettingsPrintingPage })),
  'SettingsPrintingPage',
);
const SettingsUsersPage = lazyPage(
  () => import('@/pages/settings').then((m) => ({ SettingsUsersPage: m.SettingsUsersPage })),
  'SettingsUsersPage',
);
const SettingsRolesPage = lazyPage(
  () => import('@/pages/settings/SettingsRolesPage'),
  'SettingsRolesPage',
);

const SuperAdminLoginPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminLoginPage'),
  'SuperAdminLoginPage',
);
const SuperAdminDashboardPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminDashboardPage'),
  'SuperAdminDashboardPage',
);
const SuperAdminOrganizationsPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminOrganizationsPage'),
  'SuperAdminOrganizationsPage',
);
const SuperAdminOrganizationDetailPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminOrganizationDetailPage'),
  'SuperAdminOrganizationDetailPage',
);
const SuperAdminPlansPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminPlansPage'),
  'SuperAdminPlansPage',
);
const SuperAdminBackupsPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminBackupsPage'),
  'SuperAdminBackupsPage',
);
const SuperAdminSystemSettingsPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminSystemSettingsPage'),
  'SuperAdminSystemSettingsPage',
);
const SuperAdminSupportPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminSupportPage'),
  'SuperAdminSupportPage',
);
const SuperAdminSupportDetailPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminSupportPage'),
  'SuperAdminSupportDetailPage',
);
const SupportPage = lazyPage(() => import('@/pages/SupportPage'), 'SupportPage');
const SupportDetailPage = lazyPage(
  () => import('@/pages/SupportDetailPage'),
  'SupportDetailPage',
);
const SuperAdminPlanFormPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminPlanFormPage'),
  'SuperAdminPlanFormPage',
);
const SuperAdminSubscriptionAlertsPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminSubscriptionAlertsPage'),
  'SuperAdminSubscriptionAlertsPage',
);
const SuperAdminAuditPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminAuditPage'),
  'SuperAdminAuditPage',
);
const SuperAdminNotificationsPage = lazyPage(
  () => import('@/modules/superAdmin/pages/SuperAdminNotificationsPage'),
  'SuperAdminNotificationsPage',
);
const SuperAdminActivationRequestsPage = lazyPage(
  () => import('@/pages/SuperAdminActivationRequestsPage'),
  'SuperAdminActivationRequestsPage',
);
const SuperAdminActivationRequestDetailPage = lazyPage(
  () => import('@/pages/SuperAdminActivationRequestsPage'),
  'SuperAdminActivationRequestDetailPage',
);
const PlanWelcomePage = lazyPage(
  () => import('@/modules/subscriptionActivation/pages/PlanWelcomePage'),
  'PlanWelcomePage',
);
const ActivateSubscriptionPage = lazyPage(
  () => import('@/modules/subscriptionActivation/pages/ActivateSubscriptionPage'),
  'ActivateSubscriptionPage',
);
const TrialEndedPage = lazyPage(
  () => import('@/modules/subscriptionActivation/pages/TrialEndedPage'),
  'TrialEndedPage',
);

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">
      Cargando…
    </div>
  );
}

function SuspensePage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>;
}

/**
 * Organización de rutas:
 * - Super Admin backoffice (/admin) — independiente del cliente
 * - Públicas / guest
 * - Setup wizard (auth + setup flags)
 * - App privada (auth + setup completo + permisos)
 *
 * Páginas pesadas cargan con React.lazy (code splitting).
 */
const appRoutes: RouteObject[] = [
  {
    path: '/admin',
    element: (
      <SuperAdminAuthProvider>
        <Outlet />
      </SuperAdminAuthProvider>
    ),
    children: [
      {
        path: 'login',
        element: (
          <SuspensePage>
            <SuperAdminLoginPage />
          </SuspensePage>
        ),
      },
      {
        element: <SuperAdminProtectedRoute />,
        children: [
          {
            element: <SuperAdminLayout />,
            children: [
              {
                index: true,
                element: (
                  <SuspensePage>
                    <SuperAdminDashboardPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'organizations',
                element: (
                  <SuspensePage>
                    <SuperAdminOrganizationsPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'organizations/:organizationId',
                element: (
                  <SuspensePage>
                    <SuperAdminOrganizationDetailPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'subscriptions',
                element: (
                  <SuspensePage>
                    <SuperAdminSubscriptionAlertsPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'audit',
                element: (
                  <SuspensePage>
                    <SuperAdminAuditPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'notifications',
                element: (
                  <SuspensePage>
                    <SuperAdminNotificationsPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'plans',
                element: (
                  <SuspensePage>
                    <SuperAdminPlansPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'backups',
                element: (
                  <SuspensePage>
                    <SuperAdminBackupsPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'system-settings',
                element: (
                  <SuspensePage>
                    <SuperAdminSystemSettingsPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'support',
                element: (
                  <SuspensePage>
                    <SuperAdminSupportPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'support/:id',
                element: (
                  <SuspensePage>
                    <SuperAdminSupportDetailPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'activations',
                element: (
                  <SuspensePage>
                    <SuperAdminActivationRequestsPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'activations/:id',
                element: (
                  <SuspensePage>
                    <SuperAdminActivationRequestDetailPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'plans/new',
                element: (
                  <SuspensePage>
                    <SuperAdminPlanFormPage />
                  </SuspensePage>
                ),
              },
              {
                path: 'plans/:planId',
                element: (
                  <SuspensePage>
                    <SuperAdminPlanFormPage />
                  </SuspensePage>
                ),
              },
            ],
          },
        ],
      },
    ],
  },

  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/privacidad',
    element: <PrivacyPage />,
  },
  {
    path: '/terminos',
    element: <TermsPage />,
  },
  { path: '/login', element: <LoginPage /> },
  {
    path: '/verificar-email',
    element: (
      <GuestRoute>
        <SuspensePage>
          <VerifyEmailPage />
        </SuspensePage>
      </GuestRoute>
    ),
  },
  {
    path: '/registro',
    element: (
      <GuestRoute>
        <AuthLayout
          title="Crear cuenta"
          subtitle="Registre su parqueadero y comience la prueba gratuita"
        >
          <SuspensePage>
            <SignupPage />
          </SuspensePage>
        </AuthLayout>
      </GuestRoute>
    ),
  },
  {
    path: '/recuperar-contrasena',
    element: (
      <GuestRoute>
        <SuspensePage>
          <ForgotPasswordPage />
        </SuspensePage>
      </GuestRoute>
    ),
  },
  {
    path: '/restablecer-contrasena',
    element: (
      <GuestRoute>
        <SuspensePage>
          <ResetPasswordPage />
        </SuspensePage>
      </GuestRoute>
    ),
  },
  { path: '/sesion-expirada', element: <SessionExpiredPage /> },

  {
    path: '/setup',
    element: (
      <ProtectedRoute>
        <SetupRoute>
          <SetupLayout />
        </SetupRoute>
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <SuspensePage>
            <SetupPage />
          </SuspensePage>
        ),
      },
    ],
  },

  {
    path: '/bienvenida',
    element: (
      <ProtectedRoute>
        <WelcomePage />
      </ProtectedRoute>
    ),
  },

  {
    path: '/bienvenida-plan',
    element: (
      <ProtectedRoute>
        <PlanOnboardingRoute>
          <SuspensePage>
            <PlanWelcomePage />
          </SuspensePage>
        </PlanOnboardingRoute>
      </ProtectedRoute>
    ),
  },
  {
    path: '/activar-suscripcion',
    element: (
      <ProtectedRoute>
        <SuspensePage>
          <ActivateSubscriptionPage />
        </SuspensePage>
      </ProtectedRoute>
    ),
  },
  {
    path: '/prueba-finalizada',
    element: (
      <ProtectedRoute>
        <SuspensePage>
          <TrialEndedPage />
        </SuspensePage>
      </ProtectedRoute>
    ),
  },

  {
    element: (
      <ProtectedRoute>
        <SubscriptionAccessGuard>
          <SetupGuard>
            <AppLayout />
          </SetupGuard>
        </SubscriptionAccessGuard>
      </ProtectedRoute>
    ),
    children: [
      {
        path: '/dashboard',
        element: (
          <SuspensePage>
            <DashboardPage />
          </SuspensePage>
        ),
      },
      {
        path: '/operations',
        element: (
          <RoleGuard permissions={[PERMISSIONS.TICKETS_CREATE, PERMISSIONS.TICKETS_CLOSE]}>
            <SuspensePage>
              <OperationsPage />
            </SuspensePage>
          </RoleGuard>
        ),
      },
      {
        path: '/cash',
        element: (
          <RoleGuard permissions={[PERMISSIONS.CASH_VIEW, PERMISSIONS.CASH_OPEN]}>
            <SuspensePage>
              <CashRegisterPage />
            </SuspensePage>
          </RoleGuard>
        ),
      },
      {
        path: '/reports',
        element: (
          <RoleGuard permissions={PERMISSIONS.REPORTS_VIEW}>
            <SuspensePage>
              <ReportsPage />
            </SuspensePage>
          </RoleGuard>
        ),
      },
      {
        path: '/audit',
        element: (
          <FeatureGuard feature="audit">
            <RoleGuard permissions={PERMISSIONS.AUDIT_VIEW}>
              <SuspensePage>
                <AuditPage />
              </SuspensePage>
            </RoleGuard>
          </FeatureGuard>
        ),
      },
      {
        path: '/support',
        element: (
          <RoleGuard permissions={PERMISSIONS.SUPPORT_VIEW}>
            <SuspensePage>
              <SupportPage />
            </SuspensePage>
          </RoleGuard>
        ),
      },
      {
        path: '/support/:id',
        element: (
          <RoleGuard permissions={PERMISSIONS.SUPPORT_VIEW}>
            <SuspensePage>
              <SupportDetailPage />
            </SuspensePage>
          </RoleGuard>
        ),
      },
      {
        path: '/notifications',
        element: (
          <SuspensePage>
            <NotificationsPage />
          </SuspensePage>
        ),
      },
      {
        path: '/vehicles',
        element: <Navigate to="/members" replace />,
      },
      {
        path: '/members',
        element: (
          <FeatureGuard feature="memberships">
            <RoleGuard permissions={PERMISSIONS.MEMBERS_MANAGE}>
              <SuspensePage>
                <MembersPage />
              </SuspensePage>
            </RoleGuard>
          </FeatureGuard>
        ),
      },
      {
        path: '/memberships',
        element: (
          <FeatureGuard feature="memberships">
            <RoleGuard permissions={PERMISSIONS.MEMBERSHIPS_MANAGE}>
              <SuspensePage>
                <MembershipsPage />
              </SuspensePage>
            </RoleGuard>
          </FeatureGuard>
        ),
      },
      {
        path: '/sites',
        element: (
          <FeatureGuard feature="multi_site">
            <RoleGuard permissions={PERMISSIONS.SETTINGS_MANAGE}>
              <SuspensePage>
                <SitesPage />
              </SuspensePage>
            </RoleGuard>
          </FeatureGuard>
        ),
      },
      {
        path: '/payments',
        element: (
          <RoleGuard permissions={PERMISSIONS.PAYMENTS_VIEW}>
            <SuspensePage>
              <PaymentsPage />
            </SuspensePage>
          </RoleGuard>
        ),
      },
      {
        path: '/settings',
        element: (
          <RoleGuard
            permissions={[
              PERMISSIONS.SETTINGS_MANAGE,
              PERMISSIONS.USERS_MANAGE,
              PERMISSIONS.ROLES_MANAGE,
            ]}
          >
            <SuspensePage>
              <SettingsLayout />
            </SuspensePage>
          </RoleGuard>
        ),
        children: [
          {
            index: true,
            element: (
              <SuspensePage>
                <SettingsIndexPage />
              </SuspensePage>
            ),
          },
          {
            path: 'general',
            element: (
              <RoleGuard permissions={PERMISSIONS.SETTINGS_MANAGE}>
                <SuspensePage>
                  <SettingsGeneralPage />
                </SuspensePage>
              </RoleGuard>
            ),
          },
          {
            path: 'operational',
            element: (
              <RoleGuard permissions={PERMISSIONS.SETTINGS_MANAGE}>
                <SuspensePage>
                  <SettingsOperationalPage />
                </SuspensePage>
              </RoleGuard>
            ),
          },
          {
            path: 'categories',
            element: (
              <RoleGuard permissions={PERMISSIONS.SETTINGS_MANAGE}>
                <SuspensePage>
                  <SettingsCategoriesPage />
                </SuspensePage>
              </RoleGuard>
            ),
          },
          {
            path: 'rates',
            element: (
              <RoleGuard permissions={PERMISSIONS.SETTINGS_MANAGE}>
                <SuspensePage>
                  <SettingsRatesPage />
                </SuspensePage>
              </RoleGuard>
            ),
          },
          {
            path: 'payment-methods',
            element: (
              <RoleGuard permissions={PERMISSIONS.SETTINGS_MANAGE}>
                <SuspensePage>
                  <SettingsPaymentMethodsPage />
                </SuspensePage>
              </RoleGuard>
            ),
          },
          {
            path: 'cash',
            element: (
              <RoleGuard permissions={PERMISSIONS.SETTINGS_MANAGE}>
                <SuspensePage>
                  <SettingsCashPage />
                </SuspensePage>
              </RoleGuard>
            ),
          },
          {
            path: 'printing',
            element: (
              <RoleGuard permissions={PERMISSIONS.SETTINGS_MANAGE}>
                <SuspensePage>
                  <SettingsPrintingPage />
                </SuspensePage>
              </RoleGuard>
            ),
          },
          {
            path: 'users',
            element: (
              <RoleGuard permissions={PERMISSIONS.USERS_MANAGE}>
                <SuspensePage>
                  <SettingsUsersPage />
                </SuspensePage>
              </RoleGuard>
            ),
          },
          {
            path: 'roles',
            element: (
              <RoleGuard permissions={PERMISSIONS.ROLES_MANAGE}>
                <SuspensePage>
                  <SettingsRolesPage />
                </SuspensePage>
              </RoleGuard>
            ),
          },
          {
            path: 'memberships',
            element: <Navigate to="/settings/general" replace />,
          },
          {
            path: 'integrations',
            element: <Navigate to="/settings/general" replace />,
          },
          {
            path: 'backups',
            element: <Navigate to="/settings/general" replace />,
          },
        ],
      },
      {
        path: '/acceso-denegado',
        element: <AccessDeniedPage />,
      },
    ],
  },

  { path: '*', element: <NotFoundPage /> },
];

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: appRoutes,
  },
]);
