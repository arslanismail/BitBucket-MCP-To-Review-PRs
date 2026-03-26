import type { BitbucketPaginatedResponse } from "./types.js";

const BASE_URL = "https://api.bitbucket.org/2.0";
const MAX_RETRIES = 3;
const DEFAULT_MAX_DIFF_SIZE = 1_048_576; // 1MB

export class BitbucketClient {
  private authHeader: string;
  readonly maxDiffSize: number;

  constructor(username: string, token: string, maxDiffSize?: number) {
    this.authHeader =
      "Basic " + Buffer.from(`${username}:${token}`).toString("base64");
    this.maxDiffSize = maxDiffSize ?? DEFAULT_MAX_DIFF_SIZE;
  }

  /**
   * GET-only HTTP request with Basic auth and rate-limit retry.
   */
  async get<T>(path: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(`${BASE_URL}${path}`);
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, v);
      }
    }
    return this.requestWithRetry<T>(url.toString());
  }

  /**
   * Fetch raw text content (used for diffs and file contents).
   */
  async getRaw(
    path: string,
    params?: Record<string, string>,
  ): Promise<Response> {
    const url = new URL(`${BASE_URL}${path}`);
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, v);
      }
    }
    return this.rawRequestWithRetry(url.toString());
  }

  /**
   * Follow pagination `next` links to collect all values.
   */
  async getPaginated<T>(
    path: string,
    params?: Record<string, string>,
  ): Promise<T[]> {
    const all: T[] = [];
    const firstPage = await this.get<BitbucketPaginatedResponse<T>>(
      path,
      params,
    );
    all.push(...firstPage.values);

    let nextUrl = firstPage.next;
    while (nextUrl) {
      const page = await this.requestWithRetry<BitbucketPaginatedResponse<T>>(
        nextUrl,
      );
      all.push(...page.values);
      nextUrl = page.next;
    }
    return all;
  }

  /**
   * Validate credentials by calling GET /2.0/user.
   */
  async validateConnection(): Promise<void> {
    await this.get<unknown>("/user");
  }

  /**
   * Internal: make a GET request with rate-limit retry (HTTP 429).
   * Retries up to 3 times, respecting the Retry-After header.
   */
  private async requestWithRetry<T>(url: string): Promise<T> {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      let res: Response;
      try {
        res = await fetch(url, {
          method: "GET",
          headers: { Authorization: this.authHeader },
        });
      } catch (err) {
        throw new Error(
          `Failed to connect to Bitbucket API. Check network connectivity. (${(err as Error).message})`,
        );
      }

      if (res.status === 429) {
        if (attempt >= MAX_RETRIES) {
          throw new Error(
            "Bitbucket API rate limit exceeded after multiple retries.",
          );
        }
        const retryAfter = parseInt(res.headers.get("Retry-After") ?? "5", 10);
        await this.sleep(retryAfter * 1000);
        continue;
      }

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(
          `Bitbucket API error ${res.status}: ${res.statusText}. ${body}`.trim(),
        );
      }

      return (await res.json()) as T;
    }

    // Should not reach here, but satisfy TS
    throw new Error("Bitbucket API rate limit exceeded after multiple retries.");
  }

  /**
   * Internal: raw GET with rate-limit retry — returns the Response object.
   */
  private async rawRequestWithRetry(url: string): Promise<Response> {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      let res: Response;
      try {
        res = await fetch(url, {
          method: "GET",
          headers: { Authorization: this.authHeader },
        });
      } catch (err) {
        throw new Error(
          `Failed to connect to Bitbucket API. Check network connectivity. (${(err as Error).message})`,
        );
      }

      if (res.status === 429) {
        if (attempt >= MAX_RETRIES) {
          throw new Error(
            "Bitbucket API rate limit exceeded after multiple retries.",
          );
        }
        const retryAfter = parseInt(res.headers.get("Retry-After") ?? "5", 10);
        await this.sleep(retryAfter * 1000);
        continue;
      }

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(
          `Bitbucket API error ${res.status}: ${res.statusText}. ${body}`.trim(),
        );
      }

      return res;
    }

    throw new Error("Bitbucket API rate limit exceeded after multiple retries.");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
