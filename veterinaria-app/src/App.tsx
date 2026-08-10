import { CssBaseline, ThemeProvider } from '@mui/material';

import theme from './theme/theme';
import { AuthProvider } from './contexts/AuthContext.tsx';
import AppRoutes from './routes/AppRoutes';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;