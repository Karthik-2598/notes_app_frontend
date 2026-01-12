import React, { Suspense, lazy } from 'react';
import { CssBaseline, ThemeProvider, createTheme, CircularProgress, Box } from '@mui/material';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';

// Lazy Load the Editor for performance
const Editor = lazy(() => import('./components/Editor'));

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#90caf9' },
    background: { default: '#121212', paper: '#1e1e1e' },
  },
});

function App() {
  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <BrowserRouter>
        <Box sx={{ display: 'flex', height: '100vh' }}>
          <Sidebar />
          <Box component="main" sx={{ flexGrow: 1, p: 3, overflow: 'auto' }}>
            <Suspense fallback={<Box sx={{display:'flex', justifyContent:'center', mt:5}}><CircularProgress /></Box>}>
              <Routes>
                <Route path="/note/:id" element={<Editor />} />
                <Route path="/" element={<div style={{padding: 20}}>Select a note to start editing</div>} />
              </Routes>
            </Suspense>
          </Box>
        </Box>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;