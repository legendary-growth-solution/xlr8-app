import { useState } from 'react';
import { Alert, Stack, TextField, Typography } from '@mui/material';
import { LoadingButton } from '@mui/lab';

import { AuthShell } from 'src/components/auth/auth-shell';
import { useAuth } from 'src/hooks/use-auth';
import { requestError } from 'src/services/api/staff.api';

export default function AuthPage() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(identifier, password);
    } catch (cause) {
      setError(requestError(cause, 'Could not sign in. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
        <Stack component="form" onSubmit={handleSubmit} spacing={3}>
          <Typography variant="h4" textAlign="center">Staff sign-in</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            autoFocus
            required
            label="Username or email"
            name="username"
            autoComplete="username"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
          />
          <TextField
            required
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <LoadingButton type="submit" variant="contained" loading={loading}>Sign in</LoadingButton>
        </Stack>
      </AuthShell>
  );
}
