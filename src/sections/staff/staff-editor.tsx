import { useState } from 'react';
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField,
} from '@mui/material';
import { LoadingButton } from '@mui/lab';

import { requestError, staffApi } from 'src/services/api/staff.api';
import type { RoleInfo, StaffAccount, StaffFields, StaffRole } from 'src/services/api/staff.api';

interface Props {
  account?: StaffAccount;
  roles: RoleInfo[];
  onClose: () => void;
  onSave: (account: StaffAccount) => void;
}

export function StaffEditor({ account, roles, onClose, onSave }: Props) {
  const [fields, setFields] = useState<StaffFields>({
    username: account?.username ?? '',
    email: account && !account.system_email ? account.email : '',
    role: account?.role ?? roles[0]?.key,
  });
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  const update = <Key extends keyof StaffFields>(key: Key, value: StaffFields[Key]) => {
    setFields((previous) => ({ ...previous, [key]: value }));
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setWorking(true);
    setError('');
    try {
      const saved = await staffApi.save({ ...fields, password: fields.password || undefined }, account?.id);
      onSave(saved);
    } catch (cause) {
      setError(requestError(cause, 'Could not save the staff account.'));
    } finally {
      setWorking(false);
    }
  }

  return (
    <Dialog open fullWidth maxWidth="xs" onClose={working ? undefined : onClose}>
      <form onSubmit={submit}>
        <DialogTitle>{account ? 'Edit staff account' : 'Add staff account'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              required autoFocus label="Username" autoComplete="off" value={fields.username}
              helperText="3–32 letters, numbers, dots, underscores or hyphens."
              inputProps={{ minLength: 3, maxLength: 32 }}
              onChange={(event) => update('username', event.target.value)}
            />
            <TextField
              label="Email (optional)" type="email" value={fields.email}
              helperText="Leave blank to use a system email."
              onChange={(event) => update('email', event.target.value)}
            />
            <TextField select required label="Role" value={fields.role}
              onChange={(event) => update('role', event.target.value as StaffRole)}>
              {roles.map((role) => <MenuItem key={role.key} value={role.key}>{role.name}</MenuItem>)}
            </TextField>
            <TextField
              label={account ? 'New password (optional)' : 'Initial password'}
              required={!account} type="password" autoComplete="new-password"
              value={fields.password ?? ''} inputProps={{ minLength: 12, maxLength: 128 }}
              helperText="At least 12 characters. It is temporary: the user must change it at first sign-in, within 24 hours."
              onChange={(event) => update('password', event.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={working} onClick={onClose}>Cancel</Button>
          <LoadingButton type="submit" variant="contained" loading={working}>Save</LoadingButton>
        </DialogActions>
      </form>
    </Dialog>
  );
}
