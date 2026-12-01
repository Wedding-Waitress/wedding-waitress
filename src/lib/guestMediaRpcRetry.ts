/** Retry only transport/server failures. Validation, permissions and false results are final. */
export async function guestMediaRpcRetry<T extends { error?: unknown }>(task: () => PromiseLike<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await task();
      if (!result.error || attempt >= 2 || !transient(result.error)) return result;
    } catch (error) {
      if (attempt >= 2 || !transient(error)) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 400 * 2 ** attempt));
  }
}

function transient(error: unknown): boolean {
  const value = error as { status?: number; code?: string; message?: string } | null;
  return !!value && (
    [408, 429, 500, 502, 503, 504].includes(Number(value.status)) ||
    ['40001', '40P01', '57014', 'PGRST000', 'PGRST001', 'PGRST002', 'PGRST003'].includes(value.code || '') ||
    /failed to fetch|networkerror|load failed|fetch failed/i.test(value.message || '')
  );
}
