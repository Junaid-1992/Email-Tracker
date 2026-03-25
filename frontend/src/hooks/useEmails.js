import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { emailApi, imapApi } from '../services/api';
import toast from 'react-hot-toast';

// ── IMAP Accounts ─────────────────────────────────────────────────────────────
export function useImapAccounts() {
  return useQuery({
    queryKey: ['imap-accounts'],
    queryFn: imapApi.getAll,
  });
}

export function useCreateImapAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: imapApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['imap-accounts'] });
      toast.success('Account added and sync started');
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to add account'),
  });
}

export function useDeleteImapAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: imapApi.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['imap-accounts'] });
      toast.success('Account removed');
    },
    onError: () => toast.error('Failed to remove account'),
  });
}

export function useSyncImapAccount() {
  return useMutation({
    mutationFn: imapApi.sync,
    onSuccess: () => toast.success('Sync triggered'),
    onError: () => toast.error('Sync failed'),
  });
}

// ── Emails ────────────────────────────────────────────────────────────────────
export function useEmails(filters) {
  return useInfiniteQuery({
    queryKey: ['emails', filters],
    queryFn: ({ pageParam = 1 }) => emailApi.getAll({ ...filters, page: pageParam }),
    getNextPageParam: (lastPage) => {
      const { page, pages } = lastPage.pagination;
      return page < pages ? page + 1 : undefined;
    },
    initialPageParam: 1,
  });
}

export function useEmail(id) {
  return useQuery({
    queryKey: ['email', id],
    queryFn: () => emailApi.getById(id),
    enabled: !!id,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isRead }) => emailApi.markRead(id, isRead),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['emails'] });
      qc.invalidateQueries({ queryKey: ['email', id] });
    },
  });
}

export function useUpdateTags() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, tags }) => emailApi.updateTags(id, tags),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['emails'] });
      qc.invalidateQueries({ queryKey: ['email', id] });
      toast.success('Tags updated');
    },
    onError: () => toast.error('Failed to update tags'),
  });
}

export function useDeleteEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: emailApi.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emails'] });
      toast.success('Email deleted');
    },
    onError: () => toast.error('Failed to delete email'),
  });
}

export function useSendEmail() {
  return useMutation({
    mutationFn: emailApi.send,
    onSuccess: () => toast.success('Email sent'),
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to send email'),
  });
}

export function useCreateManualEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: emailApi.createManual,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emails'] });
      toast.success('Email created');
    },
    onError: () => toast.error('Failed to create email'),
  });
}
