import { ThemeModeProvider } from './theme/ThemeModeContext';
import { AuthProvider } from './contexts/AuthContext.tsx';
import AppRoutes from './routes/AppRoutes';

function App() {
  return (
    <ThemeModeProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeModeProvider>
  );
}

export default App;