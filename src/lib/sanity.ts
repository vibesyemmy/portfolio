const SANITY_PROJECT_ID = 'kd80fuh8';
const SANITY_DATASET = 'production';
const SANITY_ENDPOINT = `https://${SANITY_PROJECT_ID}.api.sanity.io/v2025-02-19/data/query/${SANITY_DATASET}`;

/**
 * Build a CDN URL for a Sanity image asset from its `_ref`
 * (`image-<id>-<WxH>-<format>`). Returns undefined when the ref is missing.
 */
export function sanityImageUrl(ref?: string): string | undefined {
  if (!ref) return undefined;
  const parts = ref.split('-');
  const format = parts.pop();
  const dimensions = parts.pop();
  const id = parts.slice(1).join('-');
  if (!id || !dimensions || !format) return undefined;
  return `https://cdn.sanity.io/images/${SANITY_PROJECT_ID}/${SANITY_DATASET}/${id}-${dimensions}.${format}`;
}

/**
 * Execute a published-perspective GROQ query against Sanity and return the
 * result, or null when Sanity is unreachable or responds with an error.
 */
export async function fetchSanity<T>(
  query: string,
  contextLabel = 'Sanity content',
  params?: Record<string, string>,
): Promise<T | null> {
  const url = new URL(SANITY_ENDPOINT);
  url.searchParams.set('query', query);
  url.searchParams.set('perspective', 'published');
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      // Sanity expects URL query-string params to be JSON-encoded (e.g.
      // `$slug="poseidon"`), so stringify to add the required quoting.
      url.searchParams.set(`$${key}`, JSON.stringify(value));
    }
  }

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
