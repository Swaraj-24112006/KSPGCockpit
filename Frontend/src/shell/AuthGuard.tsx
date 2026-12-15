import { useEffect } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router';
import { isAuthenticated } from '../lib/auth';

export default function AuthGuard() {
  const navigate = useNavigate();
  const authed = isAuthenticated();

  useEffect(() => {
    if (!authed) return;
    const interval = setInterval(() => {
      if (!isAuthenticated()) {
        navigate('/login', { replace: true });
      }
    }, 60_000);
    return () => clearInterval(interval);
  }, [authed, navigate]);

  if (!authed) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
