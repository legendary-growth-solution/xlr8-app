import { useState } from 'react';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { LoadingButton } from '@mui/lab';

import { AuthShell } from 'src/components/auth/auth-shell';
import { useAuth } from 'src/hooks/use-auth';
import { requestError } from 'src/services/api/staff.api';

export default function ChangePasswordPage() {
  const { changePassword, logout } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (next !== confirm) {
      setError('The new passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await changePassword(current, next);
    } catch (cause) {
      setError(requestError(cause, 'Could not change the password. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
          <Stack component="form" onSubmit={handleSubmit} spacing={3}>
            <Typography variant="h4" textAlign="center">Set a new password</Typography>
            <Typography variant="body2" color="text.secondary" textAlign="center">
              You signed in with a temporary password. Choose your own to continue.
            </Typography>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField required autoFocus type="password" label="Temporary password"
              autoComplete="current-password" value={current}
              onChange={(event) => setCurrent(event.target.value)} />
            <TextField required type="password" label="New password" autoComplete="new-password"
              helperText="At least 12 characters." inputProps={{ minLength: 12, maxLength: 128 }}
              value={next} onChange={(event) => setNext(event.target.value)} />
            <TextField required type="password" label="Confirm new password"
              autoComplete="new-password" value={confirm}
              onChange={(event) => setConfirm(event.target.value)} />
            <LoadingButton type="submit" variant="contained" loading={loading}>
              Change password
            </LoadingButton>
            <Button color="inherit" onClick={() => logout()}>Sign out</Button>
          </Stack>
        </AuthShell>
  );
}
