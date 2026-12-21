import { useEffect, useState } from 'react';
import type { Me, UserRole } from '../api/me';
import { loadCurrentUser } from './currentUserCache';
import { useAuth } from './useAuth';

export type { Me, UserRole } from '../api/me';

export interface CurrentUserState {
  me: Me | null;
  name: string | null;
  role: UserRole | null;
  loading: boolean;
  error: string | null;
}

interface InternalState {
  oid: string | null;
  me: Me | null;
  error: string | null;
}

const LOAD_ERROR = 'We could not load your profile. Please try again.';

export function useCurrentUser(): CurrentUserState {
  const { account, isReady } = useAuth();
  const oid = isReady && account ? account.oid : null;
  const [state, setState] = useState<InternalState>({ oid: null, me: null, error: null });

  useEffect(() => {
    if (!oid) {
      setState({ oid: null, me: null, error: null });
      return;
    }
    let active = true;
    loadCurrentUser(oid).then(
      (me) => {
        if (active) setState({ oid, me, error: null });
      },
      () => {
        if (active) setState({ oid, me: null, error: LOAD_ERROR });