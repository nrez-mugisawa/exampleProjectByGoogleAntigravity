export const MESSAGES = {
  ERR_AUTH_001: {
    id: 'ERR_AUTH_001',
    text: 'Invalid credentials provided.',
  },
  ERR_AUTH_002: {
    id: 'ERR_AUTH_002',
    text: 'Authentication token has expired.',
  },
  ERR_AUTH_003: {
    id: 'ERR_AUTH_003',
    text: 'Invalid or missing token.',
  },
  ERR_AUTH_004: {
    id: 'ERR_AUTH_004',
    text: 'Insufficient features for this action.',
  },
  ERR_VAL_001: {
    id: 'ERR_VAL_001',
    text: 'Validation failed on the provided inputs.',
  },
  MSG_SYS_001: {
    id: 'MSG_SYS_001',
    text: 'Action completed successfully.',
  },
} as const;

export type MessageId = keyof typeof MESSAGES;
