import { useCallback, useEffect, useState } from 'react';
import { superAdminApi } from './api';
import { useDebouncedValue } from './hooks';
import type { UserRow } from './types';

export function useSuperAdminFiveSState(isTabActive: boolean) {
  const [fiveSUsers, setFiveSUsers] = useState<UserRow[]>([]);
  const [loadingFiveSUsers, setLoadingFiveSUsers] = useState(false);
  const [fiveSUsersError, setFiveSUsersError] = useState<string | null>(null);
  const [totalFiveSUsersCount, setTotalFiveSUsersCount] = useState(0);
  const [fiveSPage, setFiveSPage] = useState(1);
  const [fiveSPageSize] = useState(12);
  const [fiveSSearchQuery, setFiveSSearchQuery] = useState('');
  const debouncedFiveSSearch = useDebouncedValue(fiveSSearchQuery, 400);
  const [filterFiveSRole, setFilterFiveSRole] = useState('ALL');
  const [updatingFiveSUserId, setUpdatingFiveSUserId] = useState<number | null>(null);
  const [showFiveSModal, setShowFiveSModal] = useState(false);
  const [selectedUserForFiveS, setSelectedUserForFiveS] = useState<UserRow | null>(null);
  const [newFiveSRole, setNewFiveSRole] = useState<string>('auditor');
  const [newFiveSMf, setNewFiveSMf] = useState<string>('MF1');
  const [newFiveSShift, setNewFiveSShift] = useState<string>('ALL');

  useEffect(() => {
    setFiveSPage(1);
  }, [debouncedFiveSSearch, filterFiveSRole]);

  const fetchFiveSUsers = useCallback(
    async (signal?: AbortSignal) => {
      setLoadingFiveSUsers(true);
      setFiveSUsersError(null);
      try {
        const params = new URLSearchParams();
        params.set('page', String(fiveSPage));
        params.set('page_size', String(fiveSPageSize));
        if (debouncedFiveSSearch.trim()) params.set('search', debouncedFiveSSearch.trim());
        if (filterFiveSRole !== 'ALL') {
          params.set('module', 'fives');
          params.set('role', filterFiveSRole);
        }
        const json = await superAdminApi.getUsers(params, signal);
        if (json.results) {
          setFiveSUsers(json.results);
          setTotalFiveSUsersCount(json.count || json.results.length);
        } else if ((json as any).data) {
          setFiveSUsers((json as any).data);
          setTotalFiveSUsersCount((json as any).data.length);
        }
      } catch (e: any) {
        if (e?.name === 'AbortError' || signal?.aborted) return;
        setFiveSUsersError(e?.message || 'Failed to load 5S users. Please retry.');
      } finally {
        setLoadingFiveSUsers(false);
      }
    },
    [fiveSPage, fiveSPageSize, debouncedFiveSSearch, filterFiveSRole]
  );

  useEffect(() => {
    if (!isTabActive) return;
    const controller = new AbortController();
    fetchFiveSUsers(controller.signal);
    return () => {
      controller.abort();
    };
  }, [isTabActive, fetchFiveSUsers]);

  return {
    fiveSUsers,
    loadingFiveSUsers,
    fiveSUsersError,
    totalFiveSUsersCount,
    fiveSPage,
    setFiveSPage,
    fiveSPageSize,
    fiveSSearchQuery,
    setFiveSSearchQuery,
    filterFiveSRole,
    setFilterFiveSRole,
    updatingFiveSUserId,
    setUpdatingFiveSUserId,
    showFiveSModal,
    setShowFiveSModal,
    selectedUserForFiveS,
    setSelectedUserForFiveS,
    newFiveSRole,
    setNewFiveSRole,
    newFiveSMf,
    setNewFiveSMf,
    newFiveSShift,
    setNewFiveSShift,
    fetchFiveSUsers,
  };
}
