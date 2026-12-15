import { useState, type FormEvent } from 'react';
import { saveUser, type AuthUser } from '../../lib/auth';
import { Banner, Button, Dialog, Field, Input } from '../../ui';

interface ForcePasswordDialogProps {
  pendingUser: AuthUser | null;
  onCancel: () => void;
  onCompleted: (updatedUser: AuthUser) => void;
}

export default function ForcePasswordDialog({
  pendingUser,
  onCancel,
  onCompleted,
}: ForcePasswordDialogProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 8) {
      setError('Password is shorter than 8 characters. Enter at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Re-enter the same password in both fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = sessionStorage.getItem('kspg_access_token');
      const res = await fetch('/api/v1/auth/force-change-password/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          new_password: newPassword,
          new_password_confirm: confirmPassword,
        }),
      });

      const body = await res.json();
      if (res.ok && body.success) {
        if (pendingUser) {
          const updatedUser: AuthUser = {
            ...pendingUser,
            must_change_password: false,
          };
          saveUser(updatedUser);
          setNewPassword('');
          setConfirmPassword('');
          onCompleted(updatedUser);
        }
      } else {
        setError(
          body?.error?.message ||
            body?.new_password?.[0] ||
            'Could not update your password. Check the requirements and try again.'
        );
      }
    } catch {
      setError('Could not reach the authentication server. Check your network connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={Boolean(pendingUser)}
      onClose={onCancel}
      title="Set permanent password"
      size="sm"
      footer={
        <>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" form="force-password-form" variant="primary" loading={loading}>
            Save password
          </Button>
        </>
      }
    >
      <form id="force-password-form" onSubmit={handleSubmit} className="space-y-4">
        <Banner tone="info" title={`First sign-in for ${pendingUser?.username || 'account'}`}>
          Replace your temporary password with a permanent password of at least 8 characters to continue.
        </Banner>

        {error && <Banner tone="danger">{error}</Banner>}

        <Field label="New permanent password" hint="Use at least 8 characters." required>
          <Input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </Field>

        <Field label="Confirm permanent password" required>
          <Input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </Field>
      </form>
    </Dialog>
  );
}
