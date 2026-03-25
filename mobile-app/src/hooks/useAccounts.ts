import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { imapApi } from '../services/api';

export interface ImapAccount {
  _id: string;
  email: string;
  host: string;
  port: number;
  tls: boolean;
  isActive: boolean;
  lastSyncAt?: string;
  syncError?: string;
  createdAt: string;
}

export function useImapAccounts() {
  return useQuery<ImapAccount[]>({
    queryKey: ['imap-accounts'],
    queryFn: imapApi.getAll,
    staleTime: 60_000,
  });
}

export function useCreateImapAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: imapApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['imap-accounts'] });
    },
  });
}

export function useDeleteImapAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => imapApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['imap-accounts'] });
    },
  });
}

export function useSyncImapAccount() {
  return useMutation({
    mutationFn: (id: string) => imapApi.sync(id),
  });
}

export function useUpdateImapAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => imapApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['imap-accounts'] });
    },
  });
}
