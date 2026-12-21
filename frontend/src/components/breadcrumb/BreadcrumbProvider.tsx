import { useMemo, useState, type ReactNode } from 'react';
import { BreadcrumbContext, type BreadcrumbContextValue } from './BreadcrumbContext';

interface BreadcrumbProviderProps {
  children: ReactNode;
}

/**
 * Holds the dynamic label that detail pages supply for the last breadcrumb
 * item. Must wrap both the layout (which renders the breadcrumb) and the
 * routed page outlet (which sets the label).
 */
export function BreadcrumbProvider({ children }: BreadcrumbProviderProps) {
  const [label, setLabel] = useState<string | undefined>(undefined);

  const value = useMemo<BreadcrumbContextValue>(() => ({ label, setLabel }), [label]);

  return <BreadcrumbContext.Provider value={value}>{children}</BreadcrumbContext.Provider>;
}
