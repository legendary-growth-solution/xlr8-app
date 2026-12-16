import type { Booking } from 'src/types/booking';

import { useState, useEffect } from 'react';
import { LoadingButton } from '@mui/lab';
import {
  Stack,
  Button,
  Dialog,
  MenuItem,
  TextField,
  Typography,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';

export interface MissingRiderInput {
  name: string;
  plan_id: string;
  phone?: string;
}

export interface ConvertPlanOption {
  plan_id: string;
  title: string;
  amount: number;
  level?: number;
}

interface RiderRow {
  name: string;
  phone: string;
  plan_id: string;
}

interface ConvertMissingRidersDialogProps {
  open: boolean;
  booking: Booking | null;
  onClose: () => void;
  onConfirm: (riders: MissingRiderInput[]) => Promise<void>;
  onConvertWithoutAdding: () => void;
  loading: boolean;
  plans?: ConvertPlanOption[];
}

export function getMissingRiderCount(booking: Booking | null): number {
  if (!booking) return 0;
  const peopleCount = (booking as Booking & { people_count?: number }).people_count;
  const missing = (peopleCount ?? booking.users.length) - booking.users.length;
  return missing > 0 ? missing : 0;
}

export default function ConvertMissingRidersDialog({
  open,
  booking,
  onClose,
  onConfirm,
  onConvertWithoutAdding,
  loading,
  plans = [],
}: ConvertMissingRidersDialogProps) {
  const missingCount = getMissingRiderCount(booking);
  const defaultPlanId = booking?.users[0]?.plan_id ?? '';

  const [rows, setRows] = useState<RiderRow[]>([]);

  useEffect(() => {
    if (open) {
      setRows(
        Array.from({ length: missingCount }, () => ({
          name: '',
          phone: '',
          plan_id: defaultPlanId,
        }))
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, missingCount, booking?.booking_id]);

  const updateRow = (index: number, patch: Partial<RiderRow>) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const allNamed = rows.length > 0 && rows.every((row) => row.name.trim() !== '');

  const handleConfirm = () => {
    onConfirm(
      rows.map((row) => ({
        name: row.name.trim(),
        phone: row.phone.trim() || undefined,
        plan_id: row.plan_id,
      }))
    );
  };

  const currentRidersCount = booking?.users.length ?? 0;

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{`${missingCount} rider(s) not added yet`}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
          Add their names now, or convert with the riders we have.
        </Typography>

        <Stack spacing={2}>
          {rows.map((row, index) => (
            <Stack key={index} direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                label="Rider name"
                required
                size="small"
                fullWidth
                value={row.name}
                onChange={(e) => updateRow(index, { name: e.target.value })}
              />
              <TextField
                label="Phone (optional)"
                size="small"
                fullWidth
                value={row.phone}
                onChange={(e) => updateRow(index, { phone: e.target.value })}
              />
              <TextField
                select
                label="Level"
                size="small"
                sx={{ minWidth: 160 }}
                value={row.plan_id}
                onChange={(e) => updateRow(index, { plan_id: e.target.value })}
              >
                {plans.length > 0 ? (
                  plans.map((plan) => (
                    <MenuItem key={plan.plan_id} value={plan.plan_id}>
                      {plan.title}
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem value={row.plan_id}>{row.plan_id}</MenuItem>
                )}
              </TextField>
            </Stack>
          ))}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} color="inherit" disabled={loading}>
          Cancel
        </Button>
        <Button onClick={onConvertWithoutAdding} color="inherit" disabled={loading}>
          {`Convert with ${currentRidersCount} riders`}
        </Button>
        <LoadingButton
          variant="contained"
          onClick={handleConfirm}
          loading={loading}
          disabled={!allNamed || loading}
        >
          Add riders & convert
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
}
