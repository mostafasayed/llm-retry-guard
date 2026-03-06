import type { BackoffStrategy } from "./types";

const DEFAULT_DELAY_MS = 500;
const DEFAULT_MAX_DELAY_MS = 10_000;

export const clampDelay = (delayMs: number, maxDelayMs?: number): number => {
  const cap = maxDelayMs ?? DEFAULT_MAX_DELAY_MS;
  return Math.min(Math.max(0, delayMs), cap);
};

export const calculateDelay = (
  strategy: BackoffStrategy,
  attempt: number,
  delayMs?: number,
  maxDelayMs?: number,
): number => {
  const baseDelay = delayMs ?? DEFAULT_DELAY_MS;

  if (strategy === "fixed") {
    return clampDelay(baseDelay, maxDelayMs);
  }

  const exponential = baseDelay * 2 ** Math.max(0, attempt - 1);

  if (strategy === "exponential") {
    return clampDelay(exponential, maxDelayMs);
  }

  const jitter = Math.random() * exponential;
  return clampDelay(jitter, maxDelayMs);
};
