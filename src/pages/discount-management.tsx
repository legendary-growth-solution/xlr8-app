import {
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Iconify } from 'src/components/iconify';
import { useBoolean } from 'src/hooks/use-boolean';
import { DiscountDialog } from 'src/sections/discount/discount-dialog';
import { DiscountTable } from 'src/sections/discount/discount-table';
import { billingApi } from 'src/services/api/billing.api';
import { defaultDiscountData, DiscountCode, DiscountFormData } from 'src/types/billing';

export default function DiscountManagementPage() {
  const [discounts, setDiscounts] = useState<any>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDiscount, setSelectedDiscount] = useState<DiscountCode | null>(null);
  const [formData, setFormData] = useState<DiscountFormData>(defaultDiscountData);
  const dialog = useBoolean();
  const [error, setError] = useState<string | null>(null);
  const [hiddenUnlocked, setHiddenUnlocked] = useState(false);
  const [hiddenCodes, setHiddenCodes] = useState<DiscountCode[]>([]);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinLoading, setPinLoading] = useState(false);
  const pinDialog = useBoolean();

  const fetchDiscounts = async () => {
    try {
      setError(null);
      const response = await billingApi.getDiscountCodes();
      setDiscounts(response?.data?.discounts);
    } catch (err) {
      console.error('Error fetching discount codes:', err);
      setError('Failed to load discount codes');
      setDiscounts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscounts();
  }, []);

  const handleEdit = (discount: DiscountCode) => {
    setSelectedDiscount(discount);
    setFormData({
      code: discount.code,
      description: discount.description,
      type: discount.type,
      value: discount.value,
      status: discount.status,
      discount_remark: discount.discount_remark ?? '',
    });
    dialog.onTrue();
  };

  const handleAdd = () => {
    setSelectedDiscount(null);
    setFormData(defaultDiscountData);
    dialog.onTrue();
  };

  const handleSubmit = async () => {
    if (!formData.code || !formData.value) {
      setError('Code and Value are required fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      if (selectedDiscount) {
        await billingApi.updateDiscountCode(selectedDiscount.discount_id, {
          ...formData,
          ...(hiddenUnlocked ? { is_hidden: true } : {}),
        });
        if (hiddenUnlocked) {
          setHiddenCodes((prev) =>
            prev.map((code) =>
              code.discount_id === selectedDiscount.discount_id
                ? {
                    ...code,
                    code: formData.code,
                    description: formData.description,
                    type: formData.type,
                    value: formData.value,
                    status: formData.status,
                  }
                : code
            )
          );
        }
      } else {
        const created = await billingApi.createDiscountCode({
          ...formData,
          ...(hiddenUnlocked ? { is_hidden: true } : {}),
        });
        if (hiddenUnlocked) {
          const newHiddenCode: DiscountCode & { is_hidden: boolean } = {
            discount_id: created?.data?.discount_id ?? '',
            code: formData.code,
            description: formData.description,
            type: formData.type,
            value: formData.value,
            status: formData.status,
            is_hidden: true,
          };
          setHiddenCodes((prev) => [newHiddenCode, ...prev]);
        }
      }
      
      await fetchDiscounts();
      dialog.onFalse();
    } catch (err) {
      console.error('Error saving discount code:', err);
      setError(selectedDiscount ? 'Failed to update discount code' : 'Failed to create discount code');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (discountId: string) => {
    if (!window.confirm('Are you sure you want to delete this discount code?')) return;
    
    try {
      setLoading(true);
      setError(null);
      await billingApi.deleteDiscountCode(discountId);
      await fetchDiscounts();
    } catch (err) {
      console.error('Error deleting discount code:', err);
      setError('Failed to delete discount code');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPin = () => {
    setPinError(null);
    pinDialog.onTrue();
  };

  const handleClosePin = () => {
    setPinInput('');
    setPinError(null);
    pinDialog.onFalse();
  };

  const handleUnlockHidden = async () => {
    if (!pinInput) return;

    try {
      setPinLoading(true);
      setPinError(null);
      const response = await billingApi.getHiddenDiscountCodes(pinInput);
      setHiddenCodes(response?.data?.discounts ?? []);
      setHiddenUnlocked(true);
      handleClosePin();
    } catch (err) {
      console.error('Error loading hidden discount codes:', err);
      const status = (err as any)?.response?.status;
      setPinError(status === 403 ? 'Wrong PIN' : 'Could not load hidden codes');
    } finally {
      setPinLoading(false);
    }
  };

  const handleLockHidden = () => {
    setHiddenUnlocked(false);
    setHiddenCodes([]);
    setPinInput('');
    setPinError(null);
  };

  useEffect(() => {
    if (!hiddenUnlocked) return undefined;
    const timer = setTimeout(() => {
      setHiddenUnlocked(false);
      setHiddenCodes([]);
      setPinInput('');
      setPinError(null);
    }, 5 * 60 * 1000);
    return () => clearTimeout(timer);
  }, [hiddenUnlocked]);

  return (
    <>
      <Helmet>
        <title>Discount Codes</title>
      </Helmet>

      <Box sx={{ p: 3 }}>
        {error && (
          <Typography color="error" sx={{ mb: 2 }}>
            {error}
          </Typography>
        )}
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
          <Typography variant="h4">Discount Codes</Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={handleOpenPin}>
              Hidden codes
            </Button>
            <Button
              variant="contained"
              startIcon={<Iconify icon="eva:plus-fill" />}
              onClick={handleAdd}
            >
              New Discount Code
            </Button>
          </Stack>
        </Stack>

        <Card>
          <DiscountTable
            discounts={discounts}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onAdd={handleAdd}
            loading={loading}
          />
        </Card>

        {hiddenUnlocked && (
          <Card sx={{ mt: 3 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2 }}>
              <Typography variant="h6">Hidden codes</Typography>
              <Button variant="outlined" color="inherit" onClick={handleLockHidden}>
                Lock
              </Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Code</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell align="right">Value</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {hiddenCodes.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        No hidden codes
                      </TableCell>
                    </TableRow>
                  )}
                  {hiddenCodes.map((discount) => (
                    <TableRow key={discount.discount_id}>
                      <TableCell>
                        {discount.code}
                        <Chip label="Hidden" size="small" sx={{ ml: 1 }} />
                      </TableCell>
                      <TableCell>{discount.description}</TableCell>
                      <TableCell>{discount.type === 'percent' ? 'Percent' : 'Absolute'}</TableCell>
                      <TableCell align="right">
                        {discount.type === 'percent' ? `${discount.value}%` : `₹${discount.value}`}
                      </TableCell>
                      <TableCell>{discount.status}</TableCell>
                      <TableCell align="right">
                        <IconButton onClick={() => handleEdit(discount)}>
                          <Iconify icon="eva:edit-fill" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        )}
      </Box>

      <Dialog open={pinDialog.value} onClose={handleClosePin} maxWidth="xs" fullWidth>
        <DialogTitle>Hidden codes</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            type="password"
            label="PIN"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            error={!!pinError}
            helperText={pinError ?? undefined}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePin}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleUnlockHidden}
            disabled={!pinInput || pinLoading}
          >
            Unlock
          </Button>
        </DialogActions>
      </Dialog>

      <DiscountDialog
        open={dialog.value}
        onClose={dialog.onFalse}
        onSubmit={handleSubmit}
        loading={loading}
        formData={formData}
        setFormData={setFormData}
        isEdit={!!selectedDiscount}
      />
    </>
  );
} 