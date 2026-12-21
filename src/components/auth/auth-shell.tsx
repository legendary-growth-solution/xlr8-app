import { Box, Card, Container } from '@mui/material';
import { keyframes } from '@mui/material/styles';

const rise = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
`;

const settle = keyframes`
  from { opacity: 0; transform: scale(0.94); filter: blur(4px); }
  to { opacity: 1; transform: scale(1); filter: blur(0); }
`;

const float = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
`;

const breathe = keyframes`
  0%, 100% { opacity: 0.35; transform: scale(0.92); }
  50% { opacity: 0.7; transform: scale(1.06); }
`;

const calm = { '@media (prefers-reduced-motion: reduce)': { animation: 'none', opacity: 1 } };

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <Container maxWidth="xs">
      <Box
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        minHeight="100vh"
        py={4}
      >
        <Box
          sx={{
            position: 'relative',
            mb: 3,
            animation: `${float} 6s ease-in-out 1s infinite`,
            ...calm,
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}
        >
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              inset: '-24px -40px',
              borderRadius: '50%',
              background: (theme) => `radial-gradient(closest-side, ${theme.palette.primary.main}33, transparent)`,
              animation: `${breathe} 6s ease-in-out infinite`,
              '@media (prefers-reduced-motion: reduce)': { animation: 'none', opacity: 0.4 },
            }}
          />
          <Box
            component="img"
            src="/assets/logo/logo_clear.png"
            alt="XLR8"
            sx={{
              position: 'relative',
              display: 'block',
              width: 168,
              height: 'auto',
              opacity: 0,
              animation: `${settle} 700ms cubic-bezier(0.22, 1, 0.36, 1) 80ms forwards`,
              ...calm,
            }}
          />
        </Box>
        <Card
          sx={{
            p: 4,
            width: 1,
            opacity: 0,
            animation: `${rise} 600ms cubic-bezier(0.22, 1, 0.36, 1) 260ms forwards`,
            ...calm,
          }}
        >
          {children}
        </Card>
      </Box>
    </Container>
  );
}
