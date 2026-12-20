import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useSiteSettings } from '../hooks/useSiteSettings';

/** Finances pages: when an admin switches Finances off (Admin, Website), visitors go to the home page. */
export function FinanceGate({ children }: { children: ReactNode }) {
  const { financesEnabled } = useSiteSettings();
  if (!financesEnabled) return <Navigate to="/" replace />;
  return <>{children}</>;
}
