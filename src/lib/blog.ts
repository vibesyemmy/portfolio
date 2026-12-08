import { getCollection, type CollectionEntry } from 'astro:content';
import { fetchSanity } from './sanity';

type BlogEntry = CollectionEntry<'blog'>;

interface SanityBlogPost {
  slug: string;
  title?: string;
  description?: string;
  pubDate?: string;
  draft?: boolean;
  /** Coalesced from an uploaded cover image or the bundled public path. */
  cover?: string;
}

/** A Sanity Portable Text block (standard or custom component block). */
export interface PtBlock {
  _type: string;
  _key?: string;
  [key: string]: unknown;
}

const BLOG_BODY_QUERY = `*[_type == "blogPost" && slug.current == $slug][0].body`;

/**
 * The Sanity-hosted Portable Text body for a post, or null when it has not been
 * migrated yet. When null, the page falls back to the .md file body.
 */
export async function getBlogBody(slug: string): Promise<PtBlock[] | null> {
  const result = await fetchSanity<PtBlock[]>(BLOG_BODY_QUERY, 'blog post body', { slug });
  return result && result.length > 0 ? result : null;
}

const BLOG_QUERY = `*[_type == "blogPost"]{
  "slug": slug.current,
  title, description, pubDate, draft,
  "cover": coalesce(cover.asset->url, bundledCover)
}`;

/**
 * All blog posts: the Markdown entries with Sanity metadata overlaid per slug.
 * The .md files remain the source of the body content and the fallback whenever
 * Sanity is unreachable or a field is left blank.
 */
export async function getBlogPosts(): Promise<BlogEntry[]> {
  const entries = await getCollection('blog');
  const sanity = await fetchSanity<SanityBlogPost[]>(BLOG_QUERY, 'blog posts');

  if (!sanity || sanity.length === 0) return entries;

  const overrides = new Map(sanity.map((post) => [post.slug, post]));

  return entries.map((entry) => {
    const override = overrides.get(entry.id);
    if (!override) return entry;

    const data = entry.data;
    return {
      ...entry,
      data: {
        ...data,
        title: override.title?.trim() || data.title,
        description: override.description?.trim() || data.description,
        pubDate: override.pubDate ? new Date(override.pubDate) : data.pubDate,
        draft: override.draft ?? data.draft,
        cover: override.cover || data.cover,
      },
    };
  }) as BlogEntry[];
}
