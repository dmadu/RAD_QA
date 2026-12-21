import { createContext } from 'react';

export interface BreadcrumbContextValue {
  /** Dynamic label for the current (last) breadcrumb item, if supplied. */
  label: string | undefined;
  setLabel: (label: string | undefined) => void;
}

export const BreadcrumbContext = createContext<BreadcrumbContextValue | null>(null);
