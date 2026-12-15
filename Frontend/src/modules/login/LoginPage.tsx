import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { sanitiseUsername, saveTokens, saveUser, type AuthUser } from '../../lib/auth';
import { Banner, Button, Card, Checkbox, Field, Input } from '../../ui';
import ForcePasswordDialog from './ForcePasswordDialog';
import ForgotPasswordModal from './ForgotPasswordModal';
import { parseLoginUser } from './loginAuth';

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser) => void;
}

type LoginState = 'idle' | 'loading' | 'success' | 'error';

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginState, setLoginState] = useState<LoginState>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [pendingUser, setPendingUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (errorMessage) setErrorMessage('');
  }, [username, password]);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();

      const cleanUsername = sanitiseUsername(username);
      if (!cleanUsername) {
        setErrorMessage('Operator ID or username is missing. Enter your account identifier to sign in.');
        return;
      }
      if (!password) {
        setErrorMessage('Password is missing. Enter your password to sign in.');
        return;
      }

      setLoginState('loading');
      setErrorMessage('');

      try {
        const res = await fetch('/api/v1/auth/login/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ username: cleanUsername, password }),
        });

        let body: any = null;
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          body = await res.json();
        }

        if (res.status === 429) {
          setLoginState('error');
          setErrorMessage(
            body?.detail ||
              body?.error?.message ||
              'Too many sign-in attempts (maximum 5 per minute). Wait one minute and try again.'
          );
          setTimeout(() => setLoginState('idle'), 5000);
          return;
        }

        if (res.ok && (body?.access || body?.data?.tokens?.access)) {
          const tokens = body?.data?.tokens ?? body;
          saveTokens({ access: tokens.access, refresh: tokens.refresh || '' });

          const user = parseLoginUser(body?.data?.user, cleanUsername);
          saveUser(user);
          setLoginState('success');

          setTimeout(() => {
            onLoginSuccess(user);
          }, 600);
        } else {
          setLoginState('error');
          setErrorMessage(
            body?.error?.message ||
              'Operator ID or password was not recognized. Check your credentials and try again.'
          );
          setTimeout(() => setLoginState('idle'), 3500);
        }
      } catch {
        setLoginState('error');
        setErrorMessage(
          'Could not connect to the authentication server. Check your plant network connection and try again.'
        );
        setTimeout(() => setLoginState('idle'), 3500);
      }
    },
    [username, password, onLoginSuccess]
  );

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <Card className="p-6 space-y-5">
          <div className="border-b border-line pb-4">
            <p className="text-xs font-medium text-ink-muted">KSPG Cockpit</p>
            <h1 className="text-xl font-semibold text-ink mt-0.5">Sign in to operations</h1>
          </div>

          {errorMessage && <Banner tone="danger">{errorMessage}</Banner>}
          {loginState === 'success' && (
            <Banner tone="ok">Signed in. Opening your workspace...</Banner>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Operator ID or username" required>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loginState === 'loading' || loginState === 'success'}
                required
                autoFocus
                autoComplete="username"
              />
            </Field>

            <Field label="Password" required>
              <div className="relative flex items-center">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loginState === 'loading' || loginState === 'success'}
                  required
                  autoComplete="current-password"
                  className="pr-10"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  icon={showPassword ? EyeOff : Eye}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-1"
                />
              </div>
            </Field>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Checkbox
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                label="Remember this session"
              />
              <Button variant="ghost" size="sm" onClick={() => setIsForgotPasswordOpen(true)}>
                Forgot password?
              </Button>
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={loginState === 'loading'}
              disabled={loginState === 'success'}
              className="w-full"
            >
              Sign in
            </Button>
          </form>
        </Card>
      </div>

      <ForcePasswordDialog
        pendingUser={pendingUser}
        onCancel={() => setPendingUser(null)}
        onCompleted={(updated) => {
          setPendingUser(null);
          setLoginState('success');
          setTimeout(() => onLoginSuccess(updated), 400);
        }}
      />

      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        initialIdentifier={username}
        onClose={() => setIsForgotPasswordOpen(false)}
        onSuccessReturn={(resetUser) => {
          if (resetUser) setUsername(resetUser);
          setIsForgotPasswordOpen(false);
        }}
      />
    </div>
  );
}
