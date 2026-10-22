import { lazy } from 'react';
import { Navigate, Outlet, createBrowserRouter, useLocation } from 'react-router';
import { useWorkbench } from '@/context/workbench-context';
import { returnToFromSearch, signInPath } from '@/lib/auth-return';
import Loadable from '@/layouts/full/shared/loadable/Loadable';
import Spinner from '@/views/spinner/Spinner';

const AppShell = Loadable(lazy(() => import('@/layouts/wayline/app-shell')));
const AuthLayout = Loadable(lazy(() => import('@/layouts/wayline/auth-layout')));
const SignInPage = Loadable(lazy(() => import('@/views/wayline/sign-in-page')));
const SignUpPage = Loadable(lazy(() => import('@/views/wayline/sign-up-page')));
const OAuthCallbackPage = Loadable(lazy(() => import('@/views/wayline/oauth-callback-page')));
const DeviceActivationPage = Loadable(lazy(() => import('@/views/wayline/device-activation-page')));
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
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to={signInPath(`${location.pathname}${location.search}`)} replace />;
  return <Outlet />;
}

function WorkspaceRoute() {
  const { organizations } = useWorkbench();
  if (organizations.length === 0 && window.location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }
  return <Outlet />;
}

function PublicOnlyRoute() {
  const { ready, user, organizations } = useWorkbench();
  const location = useLocation();
  if (!ready) return <Spinner />;
  if (user) {
    const returnTo = returnToFromSearch(location.search);
    return <Navigate to={returnTo === '/' && organizations.length === 0 ? '/onboarding' : returnTo} replace />;
  }
  return <Outlet />;
}

const router = createBrowserRouter([
  {
    element: <PublicOnlyRoute />,
    children: [{
      element: <AuthLayout />,
      children: [
        { path: '/sign-in', element: <SignInPage /> },
        { path: '/sign-up', element: <SignUpPage /> },
      ],
    }],
  },
  { path: '/oauth/github/callback', element: <OAuthCallbackPage /> },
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
              { path: '/faq', element: <FaqPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);

export default router;

