import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  InfiniteData,
} from '@tanstack/react-query';
import { emailApi } from '../services/api';

export interface Email {
  _id: string;
  from: string;
  to: string;
  subject: string;
  text?: string;
  html?: string;
  date: string;
  type: 'job' | 'interview' | 'payment' | 'message' | 'other';
  isRead: boolean;
  tags: string[];
  attachments?: Array<{
    filename: string;
    contentType: string;
    size: number;
  }>;
  imapAccountId: string;
}

export interface EmailsPage {
  emails: Email[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    pages: number;
  };
}

export function useEmails(filters?: Record<string, string>) {
  return useInfiniteQuery<EmailsPage, Error, InfiniteData<EmailsPage>, any[], number>({
    queryKey: ['emails', filters],
    queryFn: ({ pageParam = 1 }) =>
      emailApi.getAll({ ...filters, page: pageParam }),
    getNextPageParam: (lastPage) => {
      const { page, pages } = lastPage.pagination;
      return page < pages ? page + 1 : undefined;
    },
    initialPageParam: 1,
    staleTime: 30_000,
  });
}

export function useEmail(id: string | null) {
  return useQuery({
    queryKey: ['email', id],
    queryFn: () => emailApi.getById(id!),
    enabled: !!id,
    staleTime: 60_000,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isRead }: { id: string; isRead: boolean }) =>
      emailApi.markRead(id, isRead),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['emails'] });
      qc.invalidateQueries({ queryKey: ['email', id] });
    },
  });
}

export function useUpdateTags() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, tags }: { id: string; tags: string[] }) =>
      emailApi.updateTags(id, tags),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['emails'] });
      qc.invalidateQueries({ queryKey: ['email', id] });
    },
  });
}

export function useDeleteEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => emailApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emails'] });
    },
  });
}

export function useSendEmail() {
  return useMutation({
    mutationFn: emailApi.send,
  });
}

export function useCreateManualEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: emailApi.createManual,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emails'] });
    },
  });
}
