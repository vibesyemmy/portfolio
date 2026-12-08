const SANITY_ENDPOINT =
  'https://kd80fuh8.api.sanity.io/v2025-02-19/data/query/production';

/**
 * Execute a published-perspective GROQ query against Sanity and return the
 * result, or null when Sanity is unreachable or responds with an error.
 */
export async function fetchSanity<T>(
  query: string,
  contextLabel = 'Sanity content',
): Promise<T | null> {
  const url = new URL(SANITY_ENDPOINT);
  url.searchParams.set('query', query);
  url.searchParams.set('perspective', 'published');

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`Sanity returned ${response.status}`);
    const { result } = (await response.json()) as { result?: T };
    return result ?? null;
  } catch (error) {
    console.warn(`Using bundled ${contextLabel} because Sanity is unavailable.`, error);
    return null;
  }
}
