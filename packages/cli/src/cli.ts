/**
 * Shared CLI helpers (e.g. bot reachability before a test run).
 */

/**
 * Check if the bot URL is reachable. Throws with a clear message if not.
 */
export async function checkUrlReachable(url: string): Promise<void> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Hi" }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`URL returned ${res.status}: ${res.statusText}`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Bot unreachable at ${url}: ${message}`);
  }
}
