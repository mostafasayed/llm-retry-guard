const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

const NETWORK_ERROR_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ETIMEDOUT",
  "EPIPE",
  "EAI_AGAIN",
]);

type ErrorLike = {
  message?: string;
  code?: string;
  status?: number;
  statusCode?: number;
  response?: { status?: number };
};

export const getErrorStatus = (error: unknown): number | undefined => {
  if (!error || typeof error !== "object") return undefined;

  const candidate = error as ErrorLike;
  return candidate.status ?? candidate.statusCode ?? candidate.response?.status;
};

export const isRetryableError = (error: unknown): boolean => {
  if (!error || typeof error !== "object") return false;

  const candidate = error as ErrorLike;
  const status = getErrorStatus(error);

  if (status && RETRYABLE_STATUS.has(status)) return true;
  if (candidate.code && NETWORK_ERROR_CODES.has(candidate.code)) return true;

  if (candidate.message) {
    const message = candidate.message.toLowerCase();
    if (message.includes("timeout")) return true;
    if (message.includes("rate limit")) return true;
  }

  return false;
};
