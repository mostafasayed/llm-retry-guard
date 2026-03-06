import { describe, expect, it } from "bun:test";
import { calculateDelay, isRetryableError, withLLMRetry } from "../src/index";

describe("withLLMRetry", () => {
  it("returns result on first attempt", async () => {
    const result = await withLLMRetry({
      retries: 2,
      call: async () => "ok",
    });

    expect(result).toBe("ok");
  });

  it("retries on retryable error", async () => {
    let attempts = 0;

    const result = await withLLMRetry({
      retries: 2,
      call: async () => {
        attempts += 1;
        if (attempts < 2) {
          const error = new Error("rate limit");
          (error as { status?: number }).status = 429;
          throw error;
        }

        return "ok";
      },
    });

    expect(result).toBe("ok");
    expect(attempts).toBe(2);
  });

  it("does not retry on non-retryable error", async () => {
    let attempts = 0;

    await expect(
      withLLMRetry({
        retries: 3,
        call: async () => {
          attempts += 1;
          const error = new Error("bad request");
          (error as { status?: number }).status = 400;
          throw error;
        },
      }),
    ).rejects.toBeInstanceOf(Error);

    expect(attempts).toBe(1);
  });

  it("calls onRetry hook with delay", async () => {
    const calls: Array<{ attempt: number; delayMs: number }> = [];

    await withLLMRetry({
      retries: 1,
      onRetry: ({ attempt, delayMs }) => {
        calls.push({ attempt, delayMs });
      },
      call: async () => {
        const error = new Error("timeout");
        throw error;
      },
    }).catch(() => undefined);

    expect(calls.length).toBe(1);
    expect(calls[0]?.attempt).toBe(1);
    expect(calls[0]?.delayMs).toBeGreaterThan(0);
  });

  it("stops when maxTotalDelayMs exceeded", async () => {
    let attempts = 0;

    await expect(
      withLLMRetry({
        retries: 5,
        maxTotalDelayMs: 1,
        call: async () => {
          attempts += 1;
          throw new Error("timeout");
        },
      }),
    ).rejects.toBeInstanceOf(Error);

    expect(attempts).toBe(1);
  });
});

describe("calculateDelay", () => {
  it("calculates fixed delay", () => {
    const delay = calculateDelay("fixed", 1, 1000, 2000);
    expect(delay).toBe(1000);
  });

  it("caps delay at maxDelayMs", () => {
    const delay = calculateDelay("exponential", 4, 1000, 1500);
    expect(delay).toBe(1500);
  });
});

describe("isRetryableError", () => {
  it("recognizes 429", () => {
    const error = new Error("rate limit");
    (error as { status?: number }).status = 429;
    expect(isRetryableError(error)).toBe(true);
  });

  it("recognizes network code", () => {
    const error = new Error("reset");
    (error as { code?: string }).code = "ECONNRESET";
    expect(isRetryableError(error)).toBe(true);
  });
});
