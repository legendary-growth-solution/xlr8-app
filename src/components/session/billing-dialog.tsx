import {
  Autocomplete,
  ToggleButton,
  ToggleButtonGroup,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Stack,
  InputAdornment,
  CircularProgress,
  FormHelperText,
  Typography,
  IconButton,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { billingApi } from 'src/services/api/billing.api';
import { ConfirmDialog } from 'src/components/dialog/confirm-dialog';
import { Iconify } from 'src/components/iconify';
import { showToast } from 'src/components/toast';
import { useEffect, useState, useCallback } from 'react';
import { BillingDetailsTable } from './billing-details-table';

const ADJUSTMENT_LABELS = [
  'Helmet damage',
  'Track damage',
  'Kart damage',
  'Late return',
  'Cancellation refund',
  'Extra time',
];

interface BillingData {
  gstNumber?: string;
  remarks?: string;
  discountCode?: string;
  discountAmount: number;
  discountType?: 'absolute' | 'percentage' | 'percent';
  totalAmount: number;
  subtotal?: number;
  adjustments?: { label: string; kind?: 'damage' | 'refund'; amount: number }[];
}

interface BillingDialogProps {
  open: boolean;
  onClose: () => void;
  groupName: string;
  groupId: string;
  billingData: BillingData | any;
  onBillingDataChange: (data: Partial<BillingData>) => void;
  onDownload: () => Promise<void>;
  isGenerating: boolean;
  billGenError: string | null;
  loading: boolean;
  hasBillingData?: boolean;
  fetchBillingData: () => void;
  localGroupUsers?: any;
  sessionId: string;
}

const GST_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/;

export function BillingDialog({
  open,
  onClose,
  groupName,
  groupId,
  billingData,
  onBillingDataChange,
  onDownload,
  isGenerating,
  billGenError,
  loading,
  hasBillingData,
  fetchBillingData,
  localGroupUsers,
  sessionId
}: BillingDialogProps) {
  const [plans, setPlans] = useState<any>([]);
  const [loadingPlans, setLoadingPlans] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string>('');
  const [gstError, setGstError] = useState<string>('');
  const [step, setStep] = useState<'coupon' | 'details'>('coupon');
  const [validatingCode, setValidatingCode] = useState(false);
  const [codeError, setCodeError] = useState<string>('');
  const [deleting, setDeleting] = useState(false);
  const [openConfirm, setOpenConfirm] = useState(false);

  const handleGstChange = (value: string) => {
    if (value && !GST_REGEX.test(value)) {
      setGstError('Invalid GST Number format');
    } else {
      setGstError('');
    }
    onBillingDataChange({
      gstNumber: value,
      discountCode: billingData?.discountCode || '',
      discountAmount: billingData?.discountAmount || 0
    });
  };

  const handleDownload = () => {
    if (billingData.gstNumber && !GST_REGEX.test(billingData.gstNumber)) {
      setGstError('Invalid GST Number format');
      return;
    }
    onDownload();
  };

  const handleValidateCode = async () => {
    if (!billingData?.discountCode) {
      setCodeError('Please enter a discount code');
      return;
    }

    try {
      setValidatingCode(true);
      setCodeError('');
      const response = await billingApi.validateDiscountCode(billingData.discountCode);

      if (!response.data.valid) {
        setCodeError(response.data.message || 'Invalid or expired discount code');
        showToast.error(response.data.message || 'Invalid or expired discount code');
        return;
      }

      showToast.success(response.data.message || 'Discount code applied successfully');
      
      const discountValue = response.data.discount_amount || 0;
      const discountType = response.data.discount_type || 'absolute';
      
      if (!localGroupUsers?.length || !plans.length) {
        onBillingDataChange({
          discountAmount: discountValue,
          discountType,
          discountCode: billingData.discountCode?.toUpperCase(),
          gstNumber: ''
        });
        setStep('details');
        return;
      }

      const total = localGroupUsers.reduce((acc: number, user: any) => {
        const userPlan = plans.find(
          (p: any) => p.plan_id === user.plan_id
        );
        if (userPlan) {
          return acc + (userPlan.amount || 0);
        }
        console.warn('Plan not found for user:', user.user_id, 'plan_id:', user.plan_id);
        return acc;
      }, 0);

      let calculatedDiscount = 0;
      if (discountType === 'percentage' || discountType === 'percent') {
        calculatedDiscount = (total * discountValue) / 100;
      } else {
        calculatedDiscount = discountValue;
      }

      const finalAmount = Math.max(0, total - calculatedDiscount);

      onBillingDataChange({
        discountAmount: calculatedDiscount,
        discountType,
        discountCode: billingData.discountCode?.toUpperCase(),
        gstNumber: '',
        subtotal: total,
        totalAmount: finalAmount
      });
      setStep('details');
    } catch (error) {
      const errorMessage = error?.response?.data?.message || 'Error validating code';
      setCodeError(errorMessage);
      showToast.error(errorMessage);
    } finally {
      setValidatingCode(false);
    }
  };

  const handleSkipCoupon = () => {
    setCodeError('');
    
    if (!localGroupUsers?.length || !plans.length) {
      setStep('details');
      return;
    }

    const total = localGroupUsers.reduce((acc: number, user: any) => {
      const userPlan = plans.find(
        (p: any) => p.plan_id === user.plan_id
      );
      if (userPlan) {
        return acc + (userPlan.amount || 0);
      }
      console.warn('Plan not found for user:', user.user_id, 'plan_id:', user.plan_id);
      return acc;
    }, 0);

    onBillingDataChange({
      discountCode: '',
      discountAmount: 0,
      gstNumber: billingData?.gstNumber || '',
      subtotal: total,
      totalAmount: total
    });
    
    setStep('details');
  };

  const calculateTotal = useCallback(() => {

    if (!localGroupUsers?.length || loadingPlans || !plans.length) return 0;

    const total = localGroupUsers.reduce((acc: number, user: any) => {
      const userPlan = plans.find(
        (p: any) => p.plan_id === user.plan_id
      );
      if (!userPlan) {
        console.warn(`Plan not found for user ${user.id || user.user_id}`);
        return acc;
      }
      return acc + (userPlan.amount || 0);
    }, 0);

    const finalAmount = total - (billingData.discountAmount || 0);

    onBillingDataChange({
      totalAmount: finalAmount,
      subtotal: total,
    });

    return total;

  }, [plans, billingData.discountAmount, localGroupUsers, onBillingDataChange, loadingPlans]);

  useEffect(() => {
    if (!hasBillingData && plans.length > 0) {
      calculateTotal();
    }
  }, [hasBillingData, calculateTotal, plans]);

  useEffect(() => {
    if (fetchBillingData && open) fetchBillingData();
    if (open) setStep('coupon');
    setCodeError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (step !== 'coupon') {
      setCodeError('');
    }
  }, [step]);

  const renderCouponStep = () => (
    <Stack spacing={3} sx={{ mt: 2 }}>
      <TextField
        label="Discount Code"
        fullWidth
        value={billingData?.discountCode}
        onChange={(e) => {
          setCodeError('');
          onBillingDataChange({ discountCode: e.target.value });
        }}
        error={!!codeError}
        helperText={codeError}
      />
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        Enter a discount code if applicable and click Validate to proceed, or click Skip to continue
        without a discount
      </Typography>
    </Stack>
  );

  const getPlans = () => {
    setLoadingPlans(true);
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    billingApi
      .getPlans({ day: today })
      .then((response) => {
        const parsedResponse = response.data as { plans?: any[]; data?: any };
        const fetchedPlans = parsedResponse.plans ?? parsedResponse.data ?? response.data;
        setPlans(Array.isArray(fetchedPlans) ? fetchedPlans : []);
      })
      .catch((error) => {
        setPlanError(error?.response?.data?.message || 'Error fetching plans');
        showToast.error(error?.response?.data?.message || 'Error fetching plans');
      })
      .finally(() => {
        setLoadingPlans(false);
      });
  };

  useEffect(() => {
    if (open && !hasBillingData) {
      getPlans();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const renderDetailsStep = () => (
    <Stack spacing={3} sx={{ mt: 2 }}>
      <TextField
        label="GST Number (Optional)"
        fullWidth
        value={billingData?.gstNumber}
        onChange={(e) => handleGstChange(e.target.value)}
        error={!!gstError}
        helperText={gstError}
      />

      <TextField
        label="Remarks (Optional)"
        fullWidth
        multiline
        rows={3}
        value={billingData?.remarks}
        onChange={(e) => onBillingDataChange({ remarks: e.target.value })}
      />

      <Stack spacing={1.5}>
        <Stack direction="row" alignItems="baseline" justifyContent="space-between">
          <Typography variant="subtitle1">Damage / Refund</Typography>
          <Typography variant="caption" color="text.secondary">
            Optional. Leave empty if none.
          </Typography>
        </Stack>
        {(billingData?.adjustments || []).map(
          (item: { label: string; kind?: 'damage' | 'refund'; amount: number }, index: number) => {
            const kind = item.kind || 'damage';
            const shownAmount = item.amount ? Math.abs(item.amount) : '';

            const updateLine = (patch: { label?: string; kind?: 'damage' | 'refund'; amount?: number }) => {
              const newList = (billingData?.adjustments || []).map(
                (a: { label: string; kind?: 'damage' | 'refund'; amount: number }, i: number) =>
                  i === index ? { ...a, ...patch } : a
              );
              onBillingDataChange({ adjustments: newList });
            };

            return (
              <Stack key={index} direction="row" spacing={1.5} alignItems="center">
                <Autocomplete
                  freeSolo
                  options={ADJUSTMENT_LABELS}
                  value={item.label}
                  inputValue={item.label}
                  onInputChange={(_, value) => updateLine({ label: value })}
                  onChange={(_, value) => updateLine({ label: value || '' })}
                  renderInput={(params) => <TextField {...params} label="Reason" size="small" />}
                  sx={{ flex: 2, minWidth: 0 }}
                />
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  value={kind}
                  onChange={(_, nextKind) => {
                    if (!nextKind) return;
                    const absolute = Math.abs(item.amount || 0);
                    updateLine({ kind: nextKind, amount: nextKind === 'refund' ? -absolute : absolute });
                  }}
                >
                  <ToggleButton value="damage">Damage</ToggleButton>
                  <ToggleButton value="refund">Refund</ToggleButton>
                </ToggleButtonGroup>
                <TextField
                  label="Amount"
                  type="number"
                  size="small"
                  value={shownAmount}
                  placeholder="0"
                  InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
                  onChange={(e) => {
                    const absolute = Math.abs(Number(e.target.value)) || 0;
                    updateLine({ amount: kind === 'refund' ? -absolute : absolute });
                  }}
                  sx={{ flex: 1, minWidth: 120 }}
                />
                <IconButton
                  onClick={() => {
                    const newList = (billingData?.adjustments || []).filter(
                      (_: unknown, i: number) => i !== index
                    );
                    onBillingDataChange({ adjustments: newList });
                  }}
                >
                  <DeleteIcon />
                </IconButton>
              </Stack>
            );
          }
        )}
        <Button
          variant="text"
          size="small"
          onClick={() =>
            onBillingDataChange({
              adjustments: [
                ...(billingData?.adjustments || []),
                { label: '', kind: 'damage', amount: 0 },
              ],
            })
          }
          sx={{ alignSelf: 'flex-start' }}
        >
          + Add damage or refund
        </Button>
      </Stack>

      <Stack spacing={2} sx={{ p: 2, bgcolor: 'background.neutral', borderRadius: 1 }}>
        <Typography variant="subtitle1">Summary</Typography>
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="body2">Total Users:</Typography>
          <Typography variant="body2">{billingData?.users?.length || localGroupUsers?.length || 0}</Typography>
        </Stack>
        {billingData?.discountCode && (
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="body2">Applied Coupon:</Typography>
            <Typography variant="body2">{billingData.discountCode?.toUpperCase()}</Typography>
          </Stack>
        )}
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="body2">Amount:</Typography>
          <Typography variant="body2">₹{billingData?.subtotal?.toFixed(2) || '0.00'}</Typography>
        </Stack>
        {billingData?.discountAmount > 0 && (
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="body2">Discount Amount:</Typography>
            <Typography variant="body2">₹{billingData.discountAmount.toFixed(2)}</Typography>
          </Stack>
        )}
        {(() => {
          const adjustmentsTotal = (billingData?.adjustments || []).reduce(
            (sum: number, a: { amount: number }) => sum + (a.amount || 0),
            0
          );
          return adjustmentsTotal !== 0 ? (
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2">Damage / Refund:</Typography>
              <Typography variant="body2">₹{adjustmentsTotal.toFixed(2)}</Typography>
            </Stack>
          ) : null;
        })()}
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="subtitle2">Final Amount:</Typography>
          <Typography variant="subtitle2">
            ₹{billingData?.totalAmount?.toFixed(2) || '0.00'}
          </Typography>
        </Stack>
      </Stack>
    </Stack>
  );

  const renderExistingBillingData = () => (
    <Stack spacing={3} sx={{ mt: 2 }}>
      <TextField
        label="GST Number"
        fullWidth
        value={billingData?.billing_data?.gstNumber}
        disabled
      />

      <TextField
        label="Discount Code"
        fullWidth
        value={billingData?.billing_data?.discountCode}
        disabled
      />

      <TextField
        label="Discount Remark"
        fullWidth
        value={billingData?.billing_data?.discount_remark || ''}
        disabled
      />

      <TextField
        label="Remarks"
        fullWidth
        multiline
        rows={3}
        value={billingData?.billing_data?.remarks}
        disabled
      />

      <BillingDetailsTable billingData={billingData} />
    </Stack>
  );

  const handleDeleteClick = () => {
    setOpenConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await billingApi.deleteBill(sessionId, groupId);
      showToast.success('Bill deleted successfully');
      onClose();
    } catch (error) {
      showToast.error('Error deleting bill');
    } finally {
      setDeleting(false);
      setOpenConfirm(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle>
          {hasBillingData ? 'Generated' : 'Generate'} Bill for {groupName}
          {hasBillingData && (
            <IconButton
              onClick={handleDeleteClick}
              disabled={deleting}
              sx={{ position: 'absolute', right: 8, top: 8 }}
            >
              <DeleteIcon />
            </IconButton>
          )}
        </DialogTitle>
        <DialogContent>
          {loading ? (
            <CircularProgress />
          ) : hasBillingData ? (
            renderExistingBillingData()
          ) : step === 'coupon' ? (
            renderCouponStep()
          ) : (
            renderDetailsStep()
          )}
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'space-between' }}>
          <FormHelperText sx={{ ml: 2, color: 'red' }}>{billGenError}</FormHelperText>
          <Stack direction="row" spacing={2}>
            {!hasBillingData && step === 'details' && (
              <Button onClick={() => setStep('coupon')}>Back</Button>
            )}
            <Button onClick={onClose} disabled={isGenerating || validatingCode || deleting}>
              Cancel
            </Button>
            {!hasBillingData && (
              <>
                {step === 'coupon' && (
                  <Button onClick={handleSkipCoupon} disabled={validatingCode}>
                    Skip
                  </Button>
                )}
                <Button
                  onClick={step === 'coupon' ? handleValidateCode : handleDownload}
                  variant="contained"
                  disabled={isGenerating || validatingCode || (step === 'details' && !!gstError)}
                  startIcon={
                    isGenerating || validatingCode ? (
                      <CircularProgress size={20} color="inherit" />
                    ) : (
                      <Iconify
                        icon={step === 'coupon' ? 'eva:checkmark-circle-2-fill' : 'eva:save-fill'}
                      />
                    )
                  }
                >
                  {isGenerating
                    ? 'Applying...'
                    : validatingCode
                      ? 'Validating...'
                      : step === 'coupon'
                        ? 'Validate Code'
                        : 'Save and Generate Bill'}
                </Button>
              </>
            )}
          </Stack>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={openConfirm}
        title="Delete Bill"
        content="Are you sure you want to delete the generated bill?"
        confirmText="Delete"
        confirmColor="error"
        loading={deleting}
        onClose={() => setOpenConfirm(false)}
        onConfirm={handleDeleteConfirm}
      />
    </>
  );
}
