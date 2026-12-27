import { Suspense, lazy, type ReactNode } from 'react';
import { Navigate, createHashRouter, useNavigate, useParams } from 'react-router';
import { getUser, isAuthenticated, logout as authLogout, saveUser, type AuthUser } from '../lib/auth';
import AuthGuard from './AuthGuard';
import ModuleGuard from './ModuleGuard';

const LoginPage = lazy(() => import('../modules/login/LoginPage'));
const LandingPage = lazy(() => import('../modules/landing/LandingPage'));
const SuperAdminDashboard = lazy(() => import('../modules/superadmin/SuperAdminDashboard'));
const DwmDashboard = lazy(() => import('../modules/dwm/DwmDashboard'));
const ChecklistModule = lazy(() => import('../modules/checklist/ChecklistModule'));
const MpsModule = lazy(() => import('../modules/mps/MpsModule'));
const FordModule = lazy(() => import('../modules/ford/FordModule'));
const DailyMdModule = lazy(() => import('../modules/daily-md/DailyMdModule'));
const NcmModule = lazy(() => import('../modules/ncm/NcmModule'));
const NcmRouteError = lazy(() =>
  import('../modules/ncm/components/NcmRouteError').then((m) => ({ default: m.NcmRouteError }))
);
const App = lazy(() => import('../App'));

const Fallback = () => (
  <div className="min-h-screen bg-canvas flex items-center justify-center text-sm text-ink-muted">
    Loading...
  </div>
);

function LoginRoute() {
  const navigate = useNavigate();
  if (isAuthenticated()) {
    const user = getUser();
    return <Navigate to={user?.is_superadmin || user?.role_category === 'superadmin' ? '/admin' : '/'} replace />;
  }
  const handleLoginSuccess = (user: AuthUser) => {
    saveUser(user);
    navigate(user.is_superadmin || user.role_category === 'superadmin' ? '/admin' : '/', { replace: true });
  };
  return <LoginPage onLoginSuccess={handleLoginSuccess} />;
}

function LandingRoute() {
  const navigate = useNavigate();
  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };
  return (
    <LandingPage
      currentUser={getUser()}
      onLaunchSFC={() => navigate('/sfc/global-dashboard')}
      onLaunchDWM={() => navigate('/dwm')}
      onLaunchMPS={() => navigate('/mps')}
      onLaunchFord={() => navigate('/ford')}
      onLaunchDailyMd={() => navigate('/daily-md')}
      onLaunchNcm={() => navigate('/ncm')}
      onLogout={handleLogout}
      onNavigateToSuperadmin={() => navigate('/admin')}
    />
  );
}

function AdminRoute() {
  const navigate = useNavigate();
  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };
  return (
    <ModuleGuard module="admin">
      <SuperAdminDashboard
        currentUser={getUser()}
        onLogout={handleLogout}
        onNavigateToCockpit={() => navigate('/')}
        onNavigateToSfc={() => navigate('/sfc/global-dashboard')}
        onNavigateToMps={() => navigate('/mps')}
        onNavigateToChecklist={() => navigate('/checklist')}
        onNavigateToFord={() => navigate('/ford')}
        onNavigateToDailyMd={() => navigate('/daily-md')}
        onNavigateToNcm={() => navigate('/ncm')}
        onNavigateToFiveS={() => navigate('/sfc/fives')}
      />
    </ModuleGuard>
  );
}

function DwmRoute() {
  const navigate = useNavigate();
  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };
  return (
    <ModuleGuard module="checklist" label="Daily Work Management (DWM)">
      <DwmDashboard
        currentUser={getUser()}
        onBackToLanding={() => navigate('/')}
        onLaunchChecklist={() => navigate('/checklist')}
        onLogout={handleLogout}
        onNavigateToSuperadmin={() => navigate('/admin')}
      />
    </ModuleGuard>
  );
}

function ChecklistRoute() {
  const navigate = useNavigate();
  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };
  return (
    <ModuleGuard module="checklist" label="Daily Work Management (Checklist)">
      <ChecklistModule
        currentUser={getUser()}
        onBackToLanding={() => navigate('/dwm')}
        onLogout={handleLogout}
        onNavigateToSuperadmin={() => navigate('/admin')}
      />
    </ModuleGuard>
  );
}

function MpsRoute() {
  const navigate = useNavigate();
  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };
  return (
    <ModuleGuard module="mps" label="Weekly MRP & Supply Operations (MPS)">
      <MpsModule
        currentUser={getUser()}
        onBackToLanding={() => navigate('/')}
        onLogout={handleLogout}
        onNavigateToSuperadmin={() => navigate('/admin')}
      />
    </ModuleGuard>
  );
}

function FordRoute() {
  const navigate = useNavigate();
  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };
  return (
    <FordModule
      currentUser={getUser()}
      onBackToLanding={() => navigate('/')}
      onLogout={handleLogout}
      onNavigateToSuperadmin={() => navigate('/admin')}
    />
  );
}

function DailyMdRoute() {
  const navigate = useNavigate();
  const { tab } = useParams<{ tab?: string }>();
  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };
  return (
    <ModuleGuard module="daily_md" label="Daily MD Report & Executive MIS">
      <DailyMdModule
        currentUser={getUser()}
        initialTab={tab}
        onBackToLanding={() => navigate('/')}
        onLogout={handleLogout}
        onNavigateToSuperadmin={() => navigate('/admin')}
      />
    </ModuleGuard>
  );
}

function NcmRoute() {
  const navigate = useNavigate();
  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };
  return (
    <ModuleGuard module="ncm" label="NCM Quarantine & Quality Control">
      <NcmModule
        currentUser={getUser()}
        onBackToLanding={() => navigate('/')}
        onLogout={handleLogout}
        onNavigateToSuperadmin={() => navigate('/admin')}
      />
    </ModuleGuard>
  );
}

const wrap = (el: ReactNode) => <Suspense fallback={<Fallback />}>{el}</Suspense>;

export const router = createHashRouter([
  { path: '/login', element: wrap(<LoginRoute />) },
  {
    element: <AuthGuard />,
    children: [
      { path: '/', element: wrap(<LandingRoute />) },
      { path: '/admin', element: wrap(<AdminRoute />) },
      { path: '/dwm', element: wrap(<DwmRoute />) },
      { path: '/checklist', element: wrap(<ChecklistRoute />) },
      { path: '/mps', element: wrap(<MpsRoute />) },
      { path: '/ford', element: wrap(<FordRoute />) },
      { path: '/daily-md', element: wrap(<DailyMdRoute />) },
      { path: '/daily-md/:tab', element: wrap(<DailyMdRoute />) },
      { path: '/ncm', element: wrap(<NcmRoute />), errorElement: wrap(<NcmRouteError />) },
      { path: '/ncm/:tab', element: wrap(<NcmRoute />), errorElement: wrap(<NcmRouteError />) },
      { path: '/sfc', element: <Navigate to="/sfc/global-dashboard" replace /> },
      { path: '/sfc/:module', element: wrap(<App />) },
      { path: '/sfc/:module/:tab', element: wrap(<App />) },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
