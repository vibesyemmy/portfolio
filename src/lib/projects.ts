import { getCollection, type CollectionEntry } from 'astro:content';
import { fetchSanity } from './sanity';

type ProjectEntry = CollectionEntry<'projects'>;

interface SanityProject {
  slug: string;
  title?: string;
  summary?: string;
  client?: string;
  role?: string;
  collaborator?: string;
  year?: number;
  kind?: 'case-study' | 'showcase' | 'branding';
  services?: string[];
  tags?: string[];
  order?: number;
  featured?: boolean;
  draft?: boolean;
  /** Coalesced from an uploaded cover image or the bundled public path. */
  cover?: string;
  liveUrl?: string;
  liveLabel?: string;
}

/** A Sanity Portable Text block (standard or custom component block). */
export interface PtBlock {
  _type: string;
  _key?: string;
  [key: string]: unknown;
}

const PROJECT_BODY_QUERY = `*[_type == "project" && slug.current == $slug][0].body`;

/**
 * The Sanity-hosted Portable Text body for a project, or null when it has not
 * been migrated yet. When null, the page falls back to the MDX file body.
 */
export async function getProjectBody(slug: string): Promise<PtBlock[] | null> {
  const result = await fetchSanity<PtBlock[]>(PROJECT_BODY_QUERY, 'project body', { slug });
  return result && result.length > 0 ? result : null;
}

const PROJECTS_QUERY = `*[_type == "project"] | order(order asc){
  "slug": slug.current,
  title, summary, client, role, collaborator, year, kind,
  services, tags, order, featured, draft, liveUrl, liveLabel,
  "cover": coalesce(cover.asset->url, bundledCover)
}`;

/**
 * All projects for the site: the MDX case-study entries with Sanity metadata
 * overlaid per slug. The MDX files remain the source of the body content and
 * the fallback whenever Sanity is unreachable or a field is left blank.
 */
export async function getProjects(): Promise<ProjectEntry[]> {
  const entries = await getCollection('projects');
  const sanity = await fetchSanity<SanityProject[]>(PROJECTS_QUERY, 'projects');

  if (!sanity || sanity.length === 0) return entries;

  const overrides = new Map(sanity.map((project) => [project.slug, project]));

  return entries.map((entry) => {
    const override = overrides.get(entry.id);
    if (!override) return entry;

    const data = entry.data;
    return {
      ...entry,
      data: {
        ...data,
        title: override.title?.trim() || data.title,
        summary: override.summary?.trim() || data.summary,
        client: override.client?.trim() || data.client,
        role: override.role?.trim() || data.role,
        collaborator: override.collaborator?.trim() || data.collaborator,
        year: override.year ?? data.year,
        kind: override.kind ?? data.kind,
        services: override.services?.length ? override.services : data.services,
        tags: override.tags?.length ? override.tags : data.tags,
        order: override.order ?? data.order,
        featured: override.featured ?? data.featured,
        draft: override.draft ?? data.draft,
        cover: override.cover || data.cover,
        liveUrl: override.liveUrl || data.liveUrl,
        liveLabel: override.liveLabel || data.liveLabel,
      },
    };
  }) as ProjectEntry[];
}
