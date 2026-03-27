import { AuthProvider } from './AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import Dashboard from './components/Dashboard';
import { Toaster } from 'sonner';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Dashboard />
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </ErrorBoundary>
  );
}
