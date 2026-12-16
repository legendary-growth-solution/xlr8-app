import {
  TextField,
  IconButton,
  InputAdornment,
  CircularProgress,
} from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface DiscountCodeFieldProps {
  code: string;
  onCodeChange: (code: string) => void;
  onValidate: () => void;
  validating: boolean;
  validated: boolean;
  error: string;
}

export function DiscountCodeField({
  code,
  onCodeChange,
  onValidate,
  validating,
  validated,
  error,
}: DiscountCodeFieldProps) {
  return (
    <TextField
      sx={{ maxWidth: 400 }}
      label="Discount Code (Optional)"
      value={code}
      onChange={(e) => onCodeChange(e.target.value)}
      placeholder="Enter discount code"
      error={!!error}
      helperText={error || (validated ? 'Discount code validated successfully' : '')}
      FormHelperTextProps={{
        sx: {
          color: validated ? 'success.main' : 'error.main',
        },
      }}
      InputProps={{
        endAdornment: code ? (
          <InputAdornment position="end">
            <IconButton
              onClick={onValidate}
              disabled={validating || !code}
              edge="end"
              color={validated ? 'success' : 'primary'}
            >
              {validating ? (
                <CircularProgress size={24} />
              ) : (
                <Iconify
                  icon={validated ? 'eva:checkmark-circle-2-fill' : 'eva:checkmark-circle-2-outline'}
                />
              )}
            </IconButton>
          </InputAdornment>
        ) : null,
      }}
    />
  );
}
