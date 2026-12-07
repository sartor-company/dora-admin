import { FormEvent, useState } from 'react';
import { authApi } from '../api/auth';
import { Button } from '../components/ui/Button';
import { Modal, ModalFooter } from '../components/ui/Modal';
import { useToast } from '../context/ToastContext';
import { useAuthStore } from '../store/authStore';

export function ForcePasswordModal() {
  const mustChange = useAuthStore((s) => s.user?.mustChangePassword === true);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const { showToast } = useToast();
  const [tempPassword, setTempPassword] = useState('');
  const [password1, setPassword1] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!mustChange) return null;

  const onSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    setError('');
    if (password1.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (password1 !== password2) {
      setError('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await authApi.changePassword(tempPassword.trim() || '', password1, password2);
      updateProfile({ mustChangePassword: false, passwordChanged: true });
      setTempPassword('');
      setPassword1('');
      setPassword2('');
      showToast('Password updated. You can continue.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => undefined}
      dismissible={false}
      title="Set a new password"
      subtitle="Your password was reset by Sartor Admin. Choose a new password to continue."
      width={440}
      footer={
        <ModalFooter>
          <Button variant="primary" disabled={saving} onClick={() => void onSubmit()}>
            {saving ? 'Saving…' : 'Save new password'}
          </Button>
        </ModalFooter>
      }
    >
      <form onSubmit={(e) => void onSubmit(e)}>
        <p style={{ fontSize: 13, color: 'var(--text2)', margin: '0 0 12px' }}>
          For security, you must replace the temporary password before using Dora Client Admin.
        </p>
        {error && (
          <div style={{ color: 'var(--red)', fontSize: 13, marginBottom: 10 }}>{error}</div>
        )}
        <label style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
          Temporary password (optional)
          <input
            className="inp"
            type="password"
            autoComplete="current-password"
            value={tempPassword}
            onChange={(e) => setTempPassword(e.target.value)}
            style={{ display: 'block', width: '100%', marginTop: 4 }}
          />
        </label>
        <label style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
          New password *
          <input
            className="inp"
            type="password"
            autoComplete="new-password"
            value={password1}
            onChange={(e) => setPassword1(e.target.value)}
            required
            style={{ display: 'block', width: '100%', marginTop: 4 }}
          />
        </label>
        <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>
          Confirm new password *
          <input
            className="inp"
            type="password"
            autoComplete="new-password"
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
            required
            style={{ display: 'block', width: '100%', marginTop: 4 }}
          />
        </label>
      </form>
    </Modal>
  );
}
