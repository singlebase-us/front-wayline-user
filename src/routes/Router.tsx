import { lazy } from 'react';
import { Navigate, Outlet, createBrowserRouter, useLocation } from 'react-router';
import { useWorkbench } from '@/context/workbench-context';
import { returnToFromSearch, signInPath } from '@/lib/auth-return';
import { decidePublicOnlyRoute, decideWorkspaceRoute } from './route-guards';
import Loadable from '@/layouts/full/shared/loadable/Loadable';
import { HoldGlobalLoading } from '@/components/wayline/global-loading-screen';
import RouteErrorPage from '@/views/wayline/route-error-page';

const AppShell = Loadable(lazy(() => import('@/layouts/wayline/app-shell')));
const AuthLayout = Loadable(lazy(() => import('@/layouts/wayline/auth-layout')));
const SignInPage = Loadable(lazy(() => import('@/views/wayline/sign-in-page')));
const SignUpPage = Loadable(lazy(() => import('@/views/wayline/sign-up-page')));
const ForgotPasswordPage = Loadable(lazy(() => import('@/views/wayline/forgot-password-page')));
const ResetPasswordPage = Loadable(lazy(() => import('@/views/wayline/reset-password-page')));
const OAuthCallbackPage = Loadable(lazy(() => import('@/views/wayline/oauth-callback-page')));
const DeviceActivationPage = Loadable(lazy(() => import('@/views/wayline/device-activation-page')));
const InvitationAcceptPage = Loadable(lazy(() => import('@/views/wayline/invitation-accept-page')));
const OnboardingPage = Loadable(lazy(() => import('@/views/wayline/onboarding-page')));
const OverviewPage = Loadable(lazy(() => import('@/views/wayline/overview-page')));
const RequestsPage = Loadable(lazy(() => import('@/views/wayline/requests-page')));
const RequestDetailPage = Loadable(lazy(() => import('@/views/wayline/request-detail-page')));
const TaskGraphEditorPage = Loadable(lazy(() => import('@/views/wayline/task-graph-editor-page')));
const ReviewPage = Loadable(lazy(() => import('@/views/wayline/review-page')));
const ProfileSettingsPage = Loadable(lazy(() => import('@/views/wayline/profile-settings-page')));
const OrganizationSettingsPage = Loadable(lazy(() => import('@/views/wayline/organization-settings-page')));
const FaqPage = Loadable(lazy(() => import('@/views/wayline/faq-page')));
const NotFoundPage = Loadable(lazy(() => import('@/views/wayline/not-found-page')));

function AuthenticatedRoute() {
  const { ready, user } = useWorkbench();
  const location = useLocation();
  // Session and organization checks are app-level waits: keep the global loading screen up.
  if (!ready) return <HoldGlobalLoading />;
  if (!user) return <Navigate to={signInPath(`${location.pathname}${location.search}`)} replace />;
  return <Outlet />;
}

function WorkspaceRoute() {
  const { organizations, organizationsLoaded } = useWorkbench();
  const location = useLocation();
  const decision = decideWorkspaceRoute({
    organizationsLoaded,
    organizationCount: organizations.length,
    pathname: location.pathname,
  });
  if (decision.type === 'loading') return <HoldGlobalLoading />;
  if (decision.type === 'redirect') return <Navigate to={decision.to} replace />;
  return <Outlet />;
}

function PublicOnlyRoute() {
  const { ready, user, organizations, organizationsLoaded } = useWorkbench();
  const location = useLocation();
  const decision = decidePublicOnlyRoute({
    ready,
    hasUser: Boolean(user),
    organizationsLoaded,
    organizationCount: organizations.length,
    returnTo: returnToFromSearch(location.search),
  });
  if (decision.type === 'loading') return <HoldGlobalLoading />;
  if (decision.type === 'redirect') return <Navigate to={decision.to} replace />;
  return <Outlet />;
}

const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <PublicOnlyRoute />,
        children: [{
          element: <AuthLayout />,
          children: [
            { path: '/sign-in', element: <SignInPage /> },
            { path: '/sign-up', element: <SignUpPage /> },
            { path: '/forgot-password', element: <ForgotPasswordPage /> },
          ],
        }],
      },
      {
        // 重置链接常常由仍然登录的浏览器点开，因此不套 PublicOnlyRoute，免得把人直接送回工作台。
        element: <AuthLayout />,
        children: [{ path: '/reset-password', element: <ResetPasswordPage /> }],
      },
      { path: '/oauth/github/callback', element: <OAuthCallbackPage /> },
      // 受邀者可能还没有账号，因此这条路由既不过 AuthenticatedRoute 也不过 WorkspaceRoute。
      { path: '/invite', element: <InvitationAcceptPage /> },
      {
        element: <AuthenticatedRoute />,
        children: [
          {
            path: '/cli/activate',
            element: <DeviceActivationPage />,
          },
          {
            element: <WorkspaceRoute />,
            children: [
              { path: '/onboarding', element: <OnboardingPage /> },
              {
                element: <AppShell />,
                children: [
                  { index: true, element: <OverviewPage /> },
                  { path: '/requests', element: <RequestsPage /> },
                  { path: '/requests/:requestId', element: <RequestDetailPage /> },
                  { path: '/requests/:requestId/graph', element: <TaskGraphEditorPage /> },
                  { path: '/requests/:requestId/reviews/:changeId', element: <ReviewPage /> },
                  { path: '/settings/profile', element: <ProfileSettingsPage /> },
                  { path: '/settings/organization', element: <OrganizationSettingsPage /> },
                  { path: '/skills', element: <Navigate to="/faq?tab=skills" replace /> },
                  { path: '/faq', element: <FaqPage /> },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default router;

