import { useContext, useEffect } from 'react';
import { BreadcrumbContext } from './BreadcrumbContext';

/**
 * Supply a dynamic label for the current breadcrumb item (e.g. a news title).
 *
 * Passing undefined (or an empty string) keeps the static fallback label.
 * The label is cleared when the calling component unmounts or replaced when
 * the label changes, so a stale title never leaks onto another page.
 */
export function useBreadcrumbLabel(label: string | undefined): void {
  const context = useContext(BreadcrumbContext);
  const setLabel = context?.setLabel;

  useEffect(() => {
    if (!setLabel) {
      return undefined;
    }
    const trimmed = label?.trim();
    setLabel(trimmed ? trimmed : undefined);
    return () => {
      setLabel(undefined);
    };
  }, [setLabel, label]);
}
