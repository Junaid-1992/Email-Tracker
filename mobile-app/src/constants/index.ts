export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';
export const WS_URL = process.env.EXPO_PUBLIC_WS_URL || 'http://localhost:5000';

export const BACKGROUND_FETCH_TASK = 'background-email-sync';

export const EMAIL_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'job', label: '💼 Jobs' },
  { value: 'interview', label: '🤝 Interviews' },
  { value: 'payment', label: '💰 Payments' },
  { value: 'message', label: '💬 Messages' },
  { value: 'other', label: '📂 Other' },
] as const;

export const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  job: { bg: '#1e3a5f', text: '#93c5fd' },
  interview: { bg: '#3b1f5e', text: '#c4b5fd' },
  payment: { bg: '#14532d', text: '#86efac' },
  message: { bg: '#1e293b', text: '#94a3b8' },
  other: { bg: '#1e293b', text: '#64748b' },
};

export interface Colors {
  primary: string;
  dark: string;
  card: string;
  border: string;
  muted: string;
  text: string;
  textDim: string;
  danger: string;
  warning: string;
  success: string;
}

export const COLORS: Colors = {
  primary: '#14a800',
  dark: '#0f172a',
  card: '#1e293b',
  border: '#334155',
  muted: '#64748b',
  text: '#f8fafc',
  textDim: '#94a3b8',
  danger: '#ef4444',
  warning: '#f59e0b',
  success: '#22c55e',
};