import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Badge, Banner, Button, Checkbox, Dialog, Field, Input } from '../../ui';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialIdentifier?: string;
  onSuccessReturn?: (username: string) => void;
}

type Step = 'request' | 'verify' | 'reset' | 'success';

const TITLES: Record<Step, string> = {
  request: 'Reset password',
  verify: 'Enter verification code',
  reset: 'Set new password',
  success: 'Password updated',
};

const STEPS: { id: Exclude<Step, 'success'>; label: string }[] = [
  { id: 'request', label: '1. Request code' },
  { id: 'verify', label: '2. Verify code' },
  { id: 'reset', label: '3. New password' },
];

export default function ForgotPasswordModal({
  isOpen,
  onClose,
  initialIdentifier = '',
  onSuccessReturn,
}: ForgotPasswordModalProps) {
  const [step, setStep] = useState<Step>('request');
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const prevIsOpenRef = useRef(false);
  const resetTokenRef = useRef('');
  const identifierRef = useRef('');

  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      setStep('request');
      const initial = initialIdentifier || sessionStorage.getItem('kspg_reset_user') || '';
      setIdentifier(initial);
      identifierRef.current = initial;
      setOtp(['', '', '', '', '', '']);
      setNewPassword('');
      setConfirmPassword('');
      setErrorMessage('');
      setResetToken('');
      resetTokenRef.current = '';
      setCooldownSeconds(0);
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, initialIdentifier]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const interval = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldownSeconds]);

  const handleRequestOtp = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    const clean = identifier.trim() || identifierRef.current.trim();
    if (!clean) {
      setErrorMessage('Username or employee ID is missing. Enter your account identifier to receive a code.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      identifierRef.current = clean;
      sessionStorage.setItem('kspg_reset_user', clean);
      localStorage.setItem('kspg_reset_user', clean);

      const res = await fetch('/api/v1/auth/forgot-password/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: clean, username: clean }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setCooldownSeconds(data?.data?.cooldown_seconds || 15);
        setStep('verify');
      } else {
        setErrorMessage(
          data?.error?.message || 'Could not send verification code. Check your username and try again.'
        );
      }
    } catch {
      setErrorMessage('Could not reach the authentication server. Check your network connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (index: number, val: string) => {
    const cleanVal = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = cleanVal;
    setOtp(next);
    if (cleanVal && index < 5) otpInputsRef.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < 6; i++) next[i] = pasted[i] || '';
    setOtp(next);
    otpInputsRef.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleVerifyOtp = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length !== 6) {
      setErrorMessage('Verification code is incomplete. Enter all 6 digits from your email.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const currentIdentifier =
        identifier.trim() ||
        identifierRef.current.trim() ||
        sessionStorage.getItem('kspg_reset_user') ||
        localStorage.getItem('kspg_reset_user') ||
        '';

      const res = await fetch('/api/v1/auth/verify-otp/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: currentIdentifier,
          username: currentIdentifier,
          otp: fullOtp,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        const token =
          data?.data?.resetToken ||
          data?.data?.reset_token ||
          data?.resetToken ||
          data?.reset_token ||
          data?.token ||
          '';
        const verifiedUsername =
          data?.data?.username ||
          data?.data?.userName ||
          data?.username ||
          data?.userName ||
          currentIdentifier;
        if (token) {
          setResetToken(token);
          resetTokenRef.current = token;
          sessionStorage.setItem('kspg_reset_token', token);
          localStorage.setItem('kspg_reset_token', token);
        }
        if (verifiedUsername) {
          setIdentifier(verifiedUsername);
          identifierRef.current = verifiedUsername;
          sessionStorage.setItem('kspg_reset_user', verifiedUsername);
          localStorage.setItem('kspg_reset_user', verifiedUsername);
        }
        setStep('reset');
      } else {
        setErrorMessage(
          data?.error?.message || 'Verification code is invalid or expired. Request a new code and try again.'
        );
      }
    } catch {
      setErrorMessage('Could not reach the authentication server. Check your network connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setErrorMessage('New password is empty. Enter a password of at least 8 characters.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage('Password is shorter than 8 characters. Enter at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Re-enter the same password in both fields.');
      return;
    }

    const currentToken =
      resetToken ||
      resetTokenRef.current ||
      sessionStorage.getItem('kspg_reset_token') ||
      localStorage.getItem('kspg_reset_token') ||
      '';

    const currentIdentifier =
      identifier.trim() ||
      identifierRef.current.trim() ||
      sessionStorage.getItem('kspg_reset_user') ||
      localStorage.getItem('kspg_reset_user') ||
      initialIdentifier.trim();

    setIsLoading(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/v1/auth/reset-password/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: currentIdentifier,
          username: currentIdentifier,
          employee_id: currentIdentifier,
          employeeId: currentIdentifier,
          reset_token: currentToken,
          resetToken: currentToken,
          token: currentToken,
          new_password: newPassword,
          newPassword: newPassword,
          password: newPassword,
          confirm_password: confirmPassword,
          confirmPassword: confirmPassword,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        sessionStorage.removeItem('kspg_reset_token');
        sessionStorage.removeItem('kspg_reset_user');
        localStorage.removeItem('kspg_reset_token');
        localStorage.removeItem('kspg_reset_user');
        setStep('success');
      } else {
        setErrorMessage(
          data?.error?.message || 'Could not reset password. Request a new verification code and try again.'
        );
      }
    } catch {
      setErrorMessage('Could not reach the authentication server. Check your network connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onClose={onClose} title={TITLES[step]} size="sm">
      <div className="space-y-4">
        {step !== 'success' && (
          <div className="flex flex-wrap items-center gap-2">
            {STEPS.map((s) => {
              const isActive = step === s.id;
              const isPast =
                (s.id === 'request' && (step === 'verify' || step === 'reset')) ||
                (s.id === 'verify' && step === 'reset');
              return (
                <Badge key={s.id} tone={isActive ? 'info' : isPast ? 'ok' : 'neutral'}>
                  {s.label}
                </Badge>
              );
            })}
          </div>
        )}

        {errorMessage && <Banner tone="danger">{errorMessage}</Banner>}

        {step === 'request' && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <p className="text-sm text-ink-muted">
              Enter your username or employee ID to receive a 6-digit verification code at your registered email address.
            </p>
            <Field label="Username or employee ID" required>
              <Input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                disabled={isLoading}
                autoFocus
              />
            </Field>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button onClick={onClose}>Cancel</Button>
              <Button type="submit" variant="primary" loading={isLoading} disabled={!identifier.trim()}>
                Send verification code
              </Button>
            </div>
          </form>
        )}

        {step === 'verify' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <p className="text-sm text-ink-muted">
              Enter the 6-digit code sent to your registered email address.
            </p>
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium text-ink">6-digit verification code</legend>
              <div className="grid grid-cols-6 gap-2">
                {otp.map((digit, idx) => (
                  <Input
                    key={idx}
                    ref={(el) => {
                      otpInputsRef.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={`Verification digit ${idx + 1}`}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                    disabled={isLoading}
                    autoFocus={idx === 0}
                    className="text-center font-code px-0"
                  />
                ))}
              </div>
            </fieldset>
            <div className="flex items-center justify-between gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleRequestOtp()}
                disabled={isLoading || cooldownSeconds > 0}
              >
                {cooldownSeconds > 0 ? `Resend code in ${cooldownSeconds}s` : 'Resend code'}
              </Button>
              <Button type="submit" variant="primary" loading={isLoading} disabled={otp.join('').length !== 6}>
                Verify code
              </Button>
            </div>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <Field label="New password" hint="Use at least 8 characters." required>
              <Input
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                disabled={isLoading}
                autoFocus
              />
            </Field>
            <Field label="Confirm password" required>
              <Input
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </Field>
            <Checkbox
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
              label="Show password characters"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button onClick={onClose}>Cancel</Button>
              <Button
                type="submit"
                variant="primary"
                loading={isLoading}
                disabled={!newPassword || !confirmPassword}
              >
                Save new password
              </Button>
            </div>
          </form>
        )}

        {step === 'success' && (
          <div className="space-y-4">
            <Banner tone="ok" title="Password updated">
              Your password has been changed and previous active sessions have been signed out.
            </Banner>
            <div className="flex justify-end">
              <Button
                variant="primary"
                onClick={() => {
                  if (onSuccessReturn) onSuccessReturn(identifier);
                  onClose();
                }}
              >
                Return to sign in
              </Button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
