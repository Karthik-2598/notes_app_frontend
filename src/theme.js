import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#6c5ce7',
      contrastText: '#ffffff',
    },
    background: {
      default: '#121212',
      paper: '#1e1e1e',   
    },
    text: {
      primary: '#ffffff',
      secondary: '#b3b3b3',
    },
    action: {
      hover: 'rgba(255, 255, 255, 0.08)',
      selected: 'rgba(108, 92, 231, 0.16)',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h5: { fontWeight: 700, letterSpacing: '-0.5px' },
    h6: { fontWeight: 600, letterSpacing: '0.5px' },
    body1: { lineHeight: 1.7 },
  },
  components: {
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: '8px', // Rounded list items
          margin: '4px 8px',   // Spacing between items
          '&.Mui-selected': {
            backgroundColor: 'rgba(108, 92, 231, 0.16) !important',
            borderLeft: '4px solid #6c5ce7', // Active indicator line
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' }, // Remove default MUI gradients
      },
    },
  },
});

export default theme;