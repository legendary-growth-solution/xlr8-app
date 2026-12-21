import { useEffect, useState } from 'react';
import {
  Alert, Button, Card, Container, LinearProgress, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Tab, Tabs, Typography,
} from '@mui/material';

import { useAuth } from 'src/hooks/use-auth';
import { RoleManager } from 'src/sections/staff/role-manager';

import { requestError, staffApi } from 'src/services/api/staff.api';
import type { RoleInfo, StaffAccount } from 'src/services/api/staff.api';
import { StaffEditor } from 'src/sections/staff/staff-editor';
import { StaffDeleteDialog } from 'src/sections/staff/staff-delete-dialog';

export default function StaffManagementPage() {
  const [accounts, setAccounts] = useState<StaffAccount[]>([]);
  const { user } = useAuth();
  const [tab, setTab] = useState<'accounts' | 'roles'>('accounts');
  const [allRoles, setAllRoles] = useState<RoleInfo[]>([]);
  const [assignable, setAssignable] = useState<string[]>([]);
  const roles = allRoles.filter(({ key }) => assignable.includes(key));
  const roleName = (key: string) => allRoles.find((role) => role.key === key)?.name ?? key;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState<StaffAccount | 'new' | null>(null);
  const [deletion, setDeletion] = useState<StaffAccount | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    staffApi.list(controller.signal)
      .then(({ users, assignable_roles, roles: roleList }) => {
        setAccounts(users);
        setAssignable(assignable_roles);
        setAllRoles(roleList);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(requestError(cause, 'Could not load staff accounts.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const save = (account: StaffAccount) => {
    setAccounts((previous) => [...previous.filter(({ id }) => id !== account.id), account]
      .sort((left, right) => left.username.localeCompare(right.username)));
    setEditor(null);
  };

  return (
    <Container maxWidth={false}>
      <Stack spacing={3}>
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
          <Typography variant="h4">Staff Management</Typography>
          {tab === 'accounts' && roles.length > 0 && (
            <Button variant="contained" onClick={() => setEditor('new')}>Add staff</Button>
          )}
        </Stack>
        {user?.role === 'superadmin' && (
          <Tabs value={tab} onChange={(_, value) => setTab(value)}>
            <Tab value="accounts" label="Accounts" />
            <Tab value="roles" label="Roles" />
          </Tabs>
        )}
        {tab === 'roles' && user?.role === 'superadmin' && (
          <RoleManager onChange={setAllRoles} />
        )}
        {tab === 'accounts' && error && <Alert severity="error">{error}</Alert>}
        {tab === 'accounts' && loading && <LinearProgress />}
        {tab === 'accounts' && !loading && !error && (
          <TableContainer component={Card}>
            <Table aria-label="Staff accounts">
              <TableHead>
                <TableRow>
                  <TableCell>Username</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {accounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell component="th" scope="row">{account.username}</TableCell>
                    <TableCell>
                      {account.email}
                      {account.system_email && (
                        <Typography display="block" variant="caption" color="text.secondary">
                          System email
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{roleName(account.role)}</TableCell>
                    <TableCell align="right">
                      {assignable.includes(account.role) && (
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button onClick={() => setEditor(account)}>Edit</Button>
                          <Button color="error" onClick={() => setDeletion(account)}>Delete</Button>
                        </Stack>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Stack>
      {editor && (
        <StaffEditor
          account={editor === 'new' ? undefined : editor}
          roles={roles}
          onSave={save}
          onClose={() => setEditor(null)}
        />
      )}
      {deletion && (
        <StaffDeleteDialog account={deletion} onClose={() => setDeletion(null)}
          onDelete={() => {
            setAccounts((previous) => previous.filter(({ id }) => id !== deletion.id));
            setDeletion(null);
          }}
        />
      )}
    </Container>
  );
}
