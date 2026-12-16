import type { Plan } from 'src/types/session';

import { useRef, useState, useEffect } from 'react';

import { LoadingButton } from '@mui/lab';
import {
  Box,
  Autocomplete,
  Stack,
  Button,
  Dialog,
  TextField,
  Typography,
  DialogTitle,
  DialogActions,
  DialogContent,
} from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { showToast } from 'src/components/toast';
import { billingApi } from 'src/services/api/billing.api';

import { BookingSummary } from './BookingSummary';
import { PlanCartSelector } from './PlanCartSelector';
import { DiscountCodeField } from './DiscountCodeField';
import { StickySummaryBar } from './StickySummaryBar';
import { UserSelectionStep } from './UserSelectionStep';
import { PeopleCountSelector } from './PeopleCountSelector';
import { calculateBookingTotal } from './bookingSummaryUtils';

import type { PlanCartSelection, DiscountInfo } from './bookingSummaryUtils';

interface NewBookingDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmitSuccess: () => void;
  plans: Plan[];
}

const steps = ['Configure Booking', 'Add Users & Details'];

const DIRECT_DISCOUNT_REMARKS = [
  'Friend referral',
  'Staff / internal',
  'Loyalty customer',
  'Event promotion',
  'Corporate tie-up',
  'Compensation for delay',
];

export function NewBookingDialog({ open, onClose, onSubmitSuccess, plans }: NewBookingDialogProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [peopleCount, setPeopleCount] = useState(1);
  const [sameForAll, setSameForAll] = useState(true);
  const [selections, setSelections] = useState<PlanCartSelection[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [isUserStepValid, setIsUserStepValid] = useState(false);
  const [discount, setDiscount] = useState<DiscountInfo | null>(null);
  const [discountCode, setDiscountCode] = useState('');
  const [validatingCode, setValidatingCode] = useState(false);
  const [codeError, setCodeError] = useState<string>('');
  const [codeValidated, setCodeValidated] = useState(false);
  const [directDiscountAmount, setDirectDiscountAmount] = useState<string>('');
  const [directDiscountRemark, setDirectDiscountRemark] = useState<string>('');
  const userStepRef = useRef<{ handleSubmit: () => Promise<void> } | null>(null);

  const handleValidateCode = async () => {
    if (!discountCode) {
      setCodeError('Please enter a discount code');
      return;
    }

    try {
      setValidatingCode(true);
      setCodeError('');
      setCodeValidated(false);
      const response = await billingApi.validateDiscountCode(discountCode);

      if (!response.data.valid) {
        setCodeError(response.data.message || 'Invalid or expired discount code');
        showToast.error(response.data.message || 'Invalid or expired discount code');
        setDiscount(null);
        return;
      }

      setCodeValidated(true);
      showToast.success(response.data.message || 'Discount code validated successfully');
      const upperCode = discountCode.toUpperCase();
      setDiscountCode(upperCode);
      setDiscount({
        code: upperCode,
        amount: response.data.discount_amount || 0,
        type: response.data.discount_type || 'absolute',
      });
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || 'Error validating code';
      setCodeError(errorMessage);
      showToast.error(errorMessage);
      setCodeValidated(false);
      setDiscount(null);
    } finally {
      setValidatingCode(false);
    }
  };

  useEffect(() => {
    if (open && plans.length > 0) {
      const defaultPlan = plans.find(p => (p.level || 1) === 2) || plans[0];
      const initialSelections: PlanCartSelection[] = [{
        planId: defaultPlan.plan_id,
        cartType: '2',
        count: peopleCount,
      }];
      setSelections(initialSelections);
    }
  }, [open, plans, peopleCount]);

  useEffect(() => {
    if (sameForAll && plans.length > 0) {
      const defaultPlan = plans.find(p => (p.level || 1) === 2) || plans[0];
      setSelections(prevSelections => {
        const masterSelection = prevSelections[0] || {
          planId: defaultPlan.plan_id,
          cartType: '2',
          count: peopleCount,
        };
        return [{ ...masterSelection, count: peopleCount }];
      });
    } else if (!sameForAll) {
      const defaultPlan = plans.find(p => (p.level || 1) === 2) || plans[0];
      setSelections(prevSelections => {
        const individualSelections: PlanCartSelection[] = Array.from(
          { length: peopleCount },
          (_, index) => prevSelections[index] || {
            planId: defaultPlan?.plan_id || '',
            cartType: '2',
            count: 1,
          }
        );
        return individualSelections;
      });
    }
  }, [peopleCount, sameForAll, plans]);

  const handleNext = () => {
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const handleClose = () => {
    setActiveStep(0);
    setPeopleCount(1);
    setSameForAll(true);
    setSelections([]);
    setDiscount(null);
    setDiscountCode('');
    setCodeError('');
    setCodeValidated(false);
    setDirectDiscountAmount('');
    setDirectDiscountRemark('');
    onClose();
  };

  const canProceedToNext = () => {
    if (activeStep === 0) {
      return peopleCount > 0 && selections.length > 0 &&
             selections.every(s => s.planId && s.cartType) &&
             (!discountCode || codeValidated);
    }
    return true;
  };

  const effectiveDiscount: DiscountInfo | null = discount || (Number(directDiscountAmount) > 0
    ? { code: 'Direct discount', amount: Number(directDiscountAmount), type: 'absolute' }
    : null);

  const { subtotal, total: totalAmount } = calculateBookingTotal({ peopleCount, selections, plans, sameForAll, discount: effectiveDiscount || undefined });

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <Stack spacing={2}>
            <PeopleCountSelector
              count={peopleCount}
              onChange={setPeopleCount}
            />

            <PlanCartSelector
              plans={plans}
              peopleCount={peopleCount}
              selections={selections}
              onChange={setSelections}
              sameForAll={sameForAll}
              onSameForAllChange={setSameForAll}
            />

            <Stack spacing={0.5}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Price: ₹{totalAmount}
              </Typography>
              {effectiveDiscount && (
                <Typography variant="body2" color="text.secondary">
                  Subtotal: ₹{subtotal}
                </Typography>
              )}
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'flex-start' }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <DiscountCodeField
                  code={discountCode}
                  onCodeChange={(value) => {
                    setDiscountCode(value);
                    setCodeError('');
                    setCodeValidated(false);
                    setDiscount(null);
                  }}
                  onValidate={handleValidateCode}
                  validating={validatingCode}
                  validated={codeValidated}
                  error={codeError}
                />
              </Box>
              <TextField
                label="Direct discount (₹)"
                type="number"
                size="small"
                fullWidth
                sx={{ flex: 1, minWidth: 0 }}
                value={directDiscountAmount}
                disabled={!!discountCode}
                onChange={(e) => {
                  const value = e.target.value;
                  setDirectDiscountAmount(value);
                  if (Number(value) > 0 && !directDiscountRemark) {
                    setDirectDiscountRemark(DIRECT_DISCOUNT_REMARKS[0]);
                  }
                }}
                inputProps={{ min: 0 }}
              />
              <Autocomplete
                freeSolo
                fullWidth
                sx={{ flex: 1, minWidth: 0 }}
                options={DIRECT_DISCOUNT_REMARKS}
                value={directDiscountRemark}
                inputValue={directDiscountRemark}
                onInputChange={(_, value) => setDirectDiscountRemark(value)}
                onChange={(_, value) => setDirectDiscountRemark(value || '')}
                disabled={!!discountCode || !(Number(directDiscountAmount) > 0)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Remark"
                    size="small"
                    inputProps={{ ...params.inputProps, maxLength: 200 }}
                  />
                )}
              />
            </Stack>

            <BookingSummary
              peopleCount={peopleCount}
              selections={selections}
              plans={plans}
              sameForAll={sameForAll}
              discount={effectiveDiscount}
            />
          </Stack>
        );
      
      case 1:
        return (
          <UserSelectionStep
            peopleCount={peopleCount}
            selections={selections}
            plans={plans}
            sameForAll={sameForAll}
            onSubmit={async (bookingData) => {
              onSubmitSuccess();
              handleClose();
            }}
            submitting={submitting}
            ref={userStepRef}
            onValidityChange={setIsUserStepValid}
            discountCode={discountCode}
            codeValidated={codeValidated}
            directDiscountAmount={Number(directDiscountAmount) || 0}
            directDiscountRemark={Number(directDiscountAmount) > 0 ? directDiscountRemark.trim() : ''}
          />
        );
      
      default:
        return null;
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose} 
      maxWidth="md" 
      fullWidth
      PaperProps={{
        sx: { 
          maxHeight: '80vh',
          height: '80vh'
        }
      }}
    >
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} flexDirection={{ xs: 'column', sm: 'row' }} gap={2}>
          <Box>
            <Typography variant="h6">
              Create Booking (Draft Session)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Configure your booking in two simple steps
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 }, alignSelf: { xs: 'stretch', sm: 'auto' } }}>
            {steps.map((label, index) => (
              <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 }, flex: { xs: 1, sm: 'none' } }}>
                <Box
                  sx={{
                    width: { xs: 20, sm: 24 },
                    height: { xs: 20, sm: 24 },
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: { xs: '0.7rem', sm: '0.75rem' },
                    fontWeight: 'bold',
                    bgcolor: activeStep >= index ? 'primary.main' : 'grey.300',
                    color: activeStep >= index ? 'primary.contrastText' : 'text.secondary',
                  }}
                >
                  {index + 1}
                </Box>
                <Typography 
                  variant="body2" 
                  sx={{ 
                    fontSize: { xs: '0.7rem', sm: '0.75rem' },
                    color: activeStep >= index ? 'text.primary' : 'text.secondary',
                    fontWeight: activeStep === index ? 'bold' : 'normal',
                    display: { xs: 'block', sm: 'block' },
                    whiteSpace: 'nowrap'
                  }}
                >
                  {label}
                </Typography>
                {index < steps.length - 1 && (
                  <Box
                    sx={{
                      width: { xs: 16, sm: 20 },
                      height: 1,
                      bgcolor: activeStep > index ? 'primary.main' : 'grey.300',
                      mx: { xs: 0.25, sm: 0.5 },
                      flex: { xs: 1, sm: 'none' }
                    }}
                  />
                )}
              </Box>
            ))}
          </Box>
        </Box>
      </DialogTitle>
      
      <DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Box sx={{ px: 3, pt: 3, flex: 1, overflowY: 'auto' }}>
          <Box sx={{ mb: 3 }}>
            {renderStepContent()}
          </Box>
        </Box>
        <StickySummaryBar
          peopleCount={peopleCount}
          total={totalAmount}
          hasDiscount={!!effectiveDiscount}
          originalTotal={effectiveDiscount ? subtotal : undefined}
        />
      </DialogContent>
      
      <DialogActions sx={{ px: 3, pb: 3, pt: 2 }}>
        <Button onClick={handleClose} color="inherit">
          Cancel
        </Button>
        
        <Box sx={{ flex: 1 }} />
        
        {activeStep > 0 && (
          <Button onClick={handleBack} color="inherit">
            Back
          </Button>
        )}
        
        {activeStep < steps.length - 1 ? (
          <Button 
            variant="contained" 
            onClick={handleNext}
            disabled={!canProceedToNext()}
          >
            Next: Add Users
          </Button>
        ) : (
          <LoadingButton
            variant="contained"
            loading={submitting}
            disabled={!isUserStepValid || submitting}
            onClick={async () => {
              if (userStepRef.current?.handleSubmit) {
                setSubmitting(true);
                try {
                  await userStepRef.current.handleSubmit();
                } finally {
                  setSubmitting(false);
                }
              }
            }}
            startIcon={<Iconify icon="eva:checkmark-circle-2-fill" />}
          >
            Create Booking
          </LoadingButton>
        )}
      </DialogActions>
    </Dialog>
  );
}
