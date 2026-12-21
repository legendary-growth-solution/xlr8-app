import { useCallback, useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { LoadingButton } from '@mui/lab';

import { requestError, staffApi } from 'src/services/api/staff.api';
import type { StaffAccount } from 'src/services/api/staff.api';

interface Props {
  account: StaffAccount;
  onClose: () => void;
  onDelete: () => void;
}

export function StaffDeleteDialog({ account, onClose, onDelete }: Props) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  const remove = useCallback(async () => {
    setWorking(true);
    setError('');
    try {
      await staffApi.remove(account.id);
      onDelete();
    } catch (cause) {
      setError(requestError(cause, 'Could not delete the staff account.'));
    } finally {
      setWorking(false);
    }
  }, [account.id, onDelete]);

  return (
    <Dialog open onClose={working ? undefined : onClose}>
      <DialogTitle>Delete staff account?</DialogTitle>
      <DialogContent>
        <Typography>{account.username} will lose access to the staff app.</Typography>
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button disabled={working} onClick={onClose}>Cancel</Button>
        <LoadingButton color="error" loading={working} onClick={remove}>Delete</LoadingButton>
      </DialogActions>
    </Dialog>
  );
}
