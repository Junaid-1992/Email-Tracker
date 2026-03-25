const { z } = require('zod');

const registerSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password required'),
});

const imapAccountSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'IMAP password required'),
  host: z.string().min(1, 'Host required'),
  port: z.number().int().min(1).max(65535),
  tls: z.boolean().optional().default(true),
});

const sendEmailSchema = z.object({
  imapAccountId: z.string().min(1, 'Account ID required'),
  to: z.string().email('Invalid recipient email'),
  subject: z.string().min(1, 'Subject required'),
  text: z.string().optional(),
  html: z.string().optional(),
});

const manualEmailSchema = z.object({
  imapAccountId: z.string().min(1, 'Account ID required'),
  from: z.string().email(),
  to: z.string().email(),
  subject: z.string(),
  text: z.string().optional(),
  html: z.string().optional(),
  date: z.string().optional(),
  type: z.enum(['job', 'interview', 'message', 'payment', 'other']).optional(),
  tags: z.array(z.string()).optional(),
});

const tagsSchema = z.object({
  tags: z.array(z.string()),
});

module.exports = {
  registerSchema,
  loginSchema,
  imapAccountSchema,
  sendEmailSchema,
  manualEmailSchema,
  tagsSchema,
};
