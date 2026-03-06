import { calculateDelay } from "./backoff";
import { isRetryableError } from "./errors";
import type { RetryContext, RetryOptions } from "./types";

const DEFAULT_BACKOFF = "exponential" as const;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

export const withLLMRetry = async <T>(options: RetryOptions<T>): Promise<T> => {
  const {
    retries,
    backoff = DEFAULT_BACKOFF,
    delayMs,
    maxDelayMs,
    maxTotalDelayMs,
    onRetry,
    shouldRetry,
    call,
  } = options;

  let attempt = 0;
  let totalDelayMs = 0;
  let lastError: unknown;

  while (attempt <= retries) {
    try {
      return await call();
    } catch (error) {
      lastError = error;
      attempt += 1;

      if (attempt > retries) break;

      const retryAllowed = shouldRetry
        ? shouldRetry(error, attempt)
        : isRetryableError(error);

      if (!retryAllowed) break;

      const delay = calculateDelay(backoff, attempt, delayMs, maxDelayMs);
      totalDelayMs += delay;

      if (maxTotalDelayMs !== undefined && totalDelayMs > maxTotalDelayMs) {
        break;
      }

      const context: RetryContext = {
        attempt,
        error,
        delayMs: delay,
      };

      onRetry?.(context);
      await sleep(delay);
    }
  }

  throw lastError;
};
