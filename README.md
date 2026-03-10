# llm-retry-guard

![npm](https://img.shields.io/npm/v/llm-retry-guard)
![npm downloads](https://img.shields.io/npm/dm/llm-retry-guard)
![license](https://img.shields.io/npm/l/llm-retry-guard)

A lightweight retry wrapper for LLM API calls. It provides safe, configurable retry logic for rate limits, transient server errors, and network issues—without duplicating retry logic across projects.

## Why

LLM APIs often fail due to transient issues such as:

- rate limits
- provider throttling
- temporary server errors
- network timeouts

Many applications implement retry logic manually, which leads to inconsistent behavior.

`llm-retry-guard` provides a small wrapper that standardizes retry behavior and prevents retrying non-retryable errors.

## Install

```bash
npm install llm-retry-guard

# or
pnpm add llm-retry-guard

# or
bun add llm-retry-guard
```

## Usage

```ts
import { withLLMRetry } from "llm-retry-guard";

const response = await withLLMRetry({
  retries: 3,
  backoff: "exponential",
  call: () => openai.responses.create({
    model: "gpt-4o-mini",
    input: "Hello"
  })
});
```

## API

```ts
withLLMRetry({
  retries: number,
  backoff?: "fixed" | "exponential" | "jitter",
  delayMs?: number,
  maxDelayMs?: number,
  maxTotalDelayMs?: number,
  onRetry?: ({ attempt, error, delayMs }) => void,
  shouldRetry?: (error, attempt) => boolean,
  call: async () => Promise<T>
}) => Promise<T>
```

### Options

| Option | Description | Default |
| --- | --- | --- |
| `retries` | Number of retry attempts | required |
| `backoff` | Backoff strategy: `fixed`, `exponential`, `jitter` | `exponential` |
| `delayMs` | Base delay in ms | `500` |
| `maxDelayMs` | Cap delay in ms | `10000` |
| `maxTotalDelayMs` | Max cumulative delay across retries | none |
| `onRetry` | Hook called before each retry | none |
| `shouldRetry` | Custom retry decision override | default classifier |

## Retryable Errors (Default)

- HTTP 429
- HTTP 5xx
- Network errors (connection reset/refused, DNS, timeouts)
- Timeout/rate limit messages

## Hooks

```ts
withLLMRetry({
  retries: 3,
  onRetry: ({ attempt, error, delayMs }) => {
    console.warn("Retrying", { attempt, delayMs });
  },
  call: () => client.responses.create({ /* ... */ })
});
```

## Example with token-budget-guard

```ts
import { withTokenBudget } from "token-budget-guard";
import { withLLMRetry } from "llm-retry-guard";

await withLLMRetry({
  retries: 3,
  call: () =>
    withTokenBudget({
      maxTokens: 2000,
      prompt,
      expectedOutputTokens: 200,
      call: () => openai.responses.create({ /* ... */ })
    })
});
```

## Works with any LLM provider

Because the retry wrapper only wraps a function call, it works with:

- OpenAI
- Anthropic
- Gemini
- AWS Bedrock
- Azure OpenAI
- Cohere
- Any custom LLM API

## Limitations

- Retries only apply to transient failures.
- Non-retryable errors (invalid requests, auth errors) are not retried by default.
- Long retry chains may increase latency if configured aggressively.

## Backoff Strategies

- `fixed`: constant delay
- `exponential`: base * 2^(attempt-1)
- `jitter`: random in [0, exponential)

## Development

```bash
bun test
bun run lint
bun run format
bun run typecheck
```
