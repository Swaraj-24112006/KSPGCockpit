import { useCallback, useEffect, useState } from 'react';
import { superAdminApi } from './api';
import { useDebouncedValue } from './hooks';
import type { UserRow } from './types';

export function useSuperAdminNcmState(isTabActive: boolean) {
  const [ncmUsers, setNcmUsers] = useState<UserRow[]>([]);
  const [loadingNcmUsers, setLoadingNcmUsers] = useState(false);
  const [ncmUsersError, setNcmUsersError] = useState<string | null>(null);
  const [totalNcmUsersCount, setTotalNcmUsersCount] = useState(0);
  const [ncmPage, setNcmPage] = useState(1);
  const [ncmPageSize] = useState(12);
  const [ncmSearchQuery, setNcmSearchQuery] = useState('');
  const debouncedNcmSearch = useDebouncedValue(ncmSearchQuery, 400);
  const [filterNcmRole, setFilterNcmRole] = useState('ALL');
  const [updatingNcmUserId, setUpdatingNcmUserId] = useState<number | null>(null);
  const [showNcmModal, setShowNcmModal] = useState(false);
  const [selectedUserForNcm, setSelectedUserForNcm] = useState<UserRow | null>(null);
  const [newNcmRole, setNewNcmRole] = useState<string>('line_operator');
  const [newNcmMf, setNewNcmMf] = useState<string>('MF1');

  const fetchNcmUsers = useCallback(
    async (signal?: AbortSignal) => {
      setLoadingNcmUsers(true);
      setNcmUsersError(null);
      try {
        const params = new URLSearchParams();
        params.set('page', String(ncmPage));
        params.set('page_size', String(ncmPageSize));
        if (debouncedNcmSearch.trim()) params.set('search', debouncedNcmSearch.trim());
        if (filterNcmRole !== 'ALL') {
          params.set('module', 'ncm');
          params.set('role', filterNcmRole);
        }
        const json = await superAdminApi.getUsers(params, signal);
        if (json.results) {
          setNcmUsers(json.results);
          setTotalNcmUsersCount(json.count || json.results.length);
        } else if ((json as any).data) {
          setNcmUsers((json as any).data);
          setTotalNcmUsersCount((json as any).data.length);
        }
      } catch (e: any) {
        if (e?.name === 'AbortError' || signal?.aborted) return;
        setNcmUsersError(e?.message || 'Failed to load NCM users. Please retry.');
      } finally {
        setLoadingNcmUsers(false);
      }
    },
    [ncmPage, ncmPageSize, debouncedNcmSearch, filterNcmRole]
  );

  useEffect(() => {
    if (!isTabActive) return;
    const controller = new AbortController();
    fetchNcmUsers(controller.signal);
    return () => {
      controller.abort();
    };
  }, [isTabActive, fetchNcmUsers]);

  return {
    ncmUsers,
    loadingNcmUsers,
    ncmUsersError,
    totalNcmUsersCount,
    ncmPage,
    setNcmPage,
    ncmPageSize,
    ncmSearchQuery,
    setNcmSearchQuery,
    filterNcmRole,
    setFilterNcmRole,
    updatingNcmUserId,
    setUpdatingNcmUserId,
    showNcmModal,
    setShowNcmModal,
    selectedUserForNcm,
    setSelectedUserForNcm,
    newNcmRole,
    setNewNcmRole,
    newNcmMf,
    setNewNcmMf,
    fetchNcmUsers,
  };
}
