import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { PlantaoPage } from './pages/PlantaoPage';
import { SimulatorPage } from './pages/SimulatorPage';

function FullScreenAuthLoader() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-slate-50 text-slate-700">
      <Loader2 className="mr-2 h-6 w-6 animate-spin text-blue-600" />
      <span className="text-xs font-semibold">Validando sessão...</span>
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return <FullScreenAuthLoader />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return <FullScreenAuthLoader />;
  }
  if (isAuthenticated) {
    return <Navigate to="/plantao" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/plantao"
          element={
            <ProtectedRoute>
              <PlantaoPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/simulador/:sessionId"
          element={
            <ProtectedRoute>
              <SimulatorPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/plantao" replace />} />
      </Routes>
    </AuthProvider>
  );
}
