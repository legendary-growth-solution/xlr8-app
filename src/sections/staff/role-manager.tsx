import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, FormGroup, LinearProgress, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { LoadingButton } from '@mui/lab';

import { requestError, rolesApi } from 'src/services/api/staff.api';
import type { PermissionInfo, RoleInfo } from 'src/services/api/staff.api';

const builtinNote: Record<string, string> = {
  superadmin: 'Full access, including roles and staff',
  admin: 'Full access, including staff',
};

export function RoleManager({ onChange }: { onChange: (roles: RoleInfo[]) => void }) {
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [permissions, setPermissions] = useState<PermissionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState<RoleInfo | 'new' | null>(null);
  const [deletion, setDeletion] = useState<RoleInfo | null>(null);

  const apply = useCallback((next: RoleInfo[]) => {
    setRoles(next);
    onChange(next);
  }, [onChange]);

  useEffect(() => {
    const controller = new AbortController();
    rolesApi.list(controller.signal)
      .then((data) => {
        setPermissions(data.permissions);
        setRoles(data.roles);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(requestError(cause, 'Could not load roles.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const label = (key: string) => permissions.find((item) => item.key === key)?.label ?? key;

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="body2" color="text.secondary">
          Built-in roles are fixed. Create custom roles with only the access a person needs.
        </Typography>
        <Button variant="contained" onClick={() => setEditor('new')}>Add role</Button>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      {loading && <LinearProgress />}
      {!loading && (
        <TableContainer component={Card}>
          <Table aria-label="Roles">
            <TableHead>
              <TableRow>
                <TableCell>Role</TableCell>
                <TableCell>Access</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {roles.map((role) => (
                <TableRow key={role.key}>
                  <TableCell component="th" scope="row">
                    {role.name}
                    {role.builtin && (
                      <Typography display="block" variant="caption" color="text.secondary">
                        Built-in
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {builtinNote[role.key] ?? (
                      <Stack direction="row" gap={0.5} flexWrap="wrap">
                        {role.permissions.map((key) => (
                          <Chip key={key} size="small" label={label(key)} />
                        ))}
                      </Stack>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    {!role.builtin && (
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button onClick={() => setEditor(role)}>Edit</Button>
                        <Button color="error" onClick={() => setDeletion(role)}>Delete</Button>
                      </Stack>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {editor && (
        <RoleEditor
          role={editor === 'new' ? undefined : editor}
          permissions={permissions}
          onClose={() => setEditor(null)}
          onSave={(saved) => {
            apply([...roles.filter(({ key }) => key !== saved.key), saved]);
            setEditor(null);
          }}
        />
      )}
      {deletion && (
        <RoleDeleteDialog
          role={deletion}
          onClose={() => setDeletion(null)}
          onDelete={() => {
            apply(roles.filter(({ key }) => key !== deletion.key));
            setDeletion(null);
          }}
        />
      )}
    </Stack>
  );
}

function RoleEditor({ role, permissions, onClose, onSave }: {
  role?: RoleInfo;
  permissions: PermissionInfo[];
  onClose: () => void;
  onSave: (role: RoleInfo) => void;
}) {
  const [name, setName] = useState(role?.name ?? '');
  const [selected, setSelected] = useState<string[]>(role?.permissions ?? []);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  const toggle = (key: string) => setSelected((previous) => (
    previous.includes(key) ? previous.filter((item) => item !== key) : [...previous, key]
  ));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setWorking(true);
    setError('');
    try {
      onSave(await rolesApi.save({ name, permissions: selected }, role?.key));
    } catch (cause) {
      setError(requestError(cause, 'Could not save the role.'));
    } finally {
      setWorking(false);
    }
  }

  return (
    <Dialog open fullWidth maxWidth="xs" onClose={working ? undefined : onClose}>
      <form onSubmit={submit}>
        <DialogTitle>{role ? 'Edit role' : 'Add role'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              required autoFocus label="Role name" value={name}
              inputProps={{ minLength: 2, maxLength: 40 }}
              onChange={(event) => setName(event.target.value)}
            />
            <Typography variant="subtitle2">Can access</Typography>
            <FormGroup>
              {permissions.map((permission) => (
                <FormControlLabel
                  key={permission.key}
                  label={permission.label}
                  control={(
                    <Checkbox
                      checked={selected.includes(permission.key)}
                      onChange={() => toggle(permission.key)}
                    />
                  )}
                />
              ))}
            </FormGroup>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={working} onClick={onClose}>Cancel</Button>
          <LoadingButton
            type="submit" variant="contained" loading={working} disabled={selected.length === 0}
          >
            Save
          </LoadingButton>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function RoleDeleteDialog({ role, onClose, onDelete }: {
  role: RoleInfo;
  onClose: () => void;
  onDelete: () => void;
}) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    setWorking(true);
    setError('');
    try {
      await rolesApi.remove(role.key);
      onDelete();
    } catch (cause) {
      setError(requestError(cause, 'Could not delete the role.'));
    } finally {
      setWorking(false);
    }
  }

  return (
    <Dialog open onClose={working ? undefined : onClose}>
      <DialogTitle>Delete {role.name}?</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Typography>
          A role can only be deleted when no staff account uses it.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button disabled={working} onClick={onClose}>Cancel</Button>
        <LoadingButton color="error" variant="contained" loading={working} onClick={remove}>
          Delete
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
}
