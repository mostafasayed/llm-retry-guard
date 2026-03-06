export type BackoffStrategy = "fixed" | "exponential" | "jitter";

export type RetryContext = {
  attempt: number;
  error: unknown;
  delayMs: number;
};

export type RetryOptions<T> = {
  retries: number;
  backoff?: BackoffStrategy;
  delayMs?: number;
  maxDelayMs?: number;
  maxTotalDelayMs?: number;
  onRetry?: (context: RetryContext) => void;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  call: () => Promise<T>;
};
