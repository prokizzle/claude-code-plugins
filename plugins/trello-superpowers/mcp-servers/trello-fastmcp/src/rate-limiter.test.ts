import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { TokenBucketRateLimiter, createTrelloRateLimiters } from "./rate-limiter.js";

describe("TokenBucketRateLimiter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests up to maxTokens", () => {
    const limiter = new TokenBucketRateLimiter(3, 10000);
    expect(limiter.canMakeRequest()).toBe(true);
    expect(limiter.canMakeRequest()).toBe(true);
    expect(limiter.canMakeRequest()).toBe(true);
    expect(limiter.canMakeRequest()).toBe(false);
  });

  it("refills tokens over time", () => {
    const limiter = new TokenBucketRateLimiter(2, 1000);
    // Use both tokens
    limiter.canMakeRequest();
    limiter.canMakeRequest();
    expect(limiter.canMakeRequest()).toBe(false);

    // Advance time to refill 1 token
    vi.advanceTimersByTime(500);
    expect(limiter.canMakeRequest()).toBe(true);
    expect(limiter.canMakeRequest()).toBe(false);
  });

  it("does not exceed maxTokens on refill", () => {
    const limiter = new TokenBucketRateLimiter(2, 1000);
    // Advance a lot of time without using tokens
    vi.advanceTimersByTime(10000);
    // Should still only have 2 tokens max
    expect(limiter.canMakeRequest()).toBe(true);
    expect(limiter.canMakeRequest()).toBe(true);
    expect(limiter.canMakeRequest()).toBe(false);
  });

  it("waitForAvailableToken resolves immediately when tokens available", async () => {
    const limiter = new TokenBucketRateLimiter(1, 1000);
    await limiter.waitForAvailableToken();
    // Token was consumed
    expect(limiter.canMakeRequest()).toBe(false);
  });

  it("waitForAvailableToken waits and resolves when tokens refill", async () => {
    const limiter = new TokenBucketRateLimiter(1, 1000);
    limiter.canMakeRequest(); // exhaust tokens

    const promise = limiter.waitForAvailableToken();
    // Advance time to refill
    vi.advanceTimersByTime(1100);
    await promise;
    // Resolved - the token was consumed by waitForAvailableToken
  });
});

describe("createTrelloRateLimiters", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("creates apiKeyLimiter and tokenLimiter", () => {
    const limiters = createTrelloRateLimiters();
    expect(limiters.apiKeyLimiter).toBeInstanceOf(TokenBucketRateLimiter);
    expect(limiters.tokenLimiter).toBeInstanceOf(TokenBucketRateLimiter);
  });

  it("waitForAvailable waits on both limiters", async () => {
    const limiters = createTrelloRateLimiters();
    // Should resolve immediately since both have tokens
    await limiters.waitForAvailable();
  });
});
