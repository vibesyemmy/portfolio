import { fetchSanity } from './sanity';
import aboutData from '../data/about.json';

export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  /** Highlights the timeline marker for the current role. */
  current?: boolean;
  /** Short suffix shown after the period (e.g. an overlapping engagement). */
  concurrent?: string;
  /** Small pill beside the role (e.g. "Contract"). */
  label?: string;
  summary?: string;
  points?: string[];
}

export interface Certification {
  name: string;
  issuer: string;
  year: string;
}

export interface Education {
  school: string;
  degree: string;
  year: string;
}

export interface AboutContent {
  title: string;
  bio: string;
  /** Resolved résumé URL from Sanity; falls back to the bundled file when absent. */
  resumeUrl?: string;
  experience: ExperienceItem[];
  certifications: Certification[];
  education: Education[];
}

export const DEFAULT_ABOUT = aboutData as AboutContent;

const ABOUT_QUERY = `*[_id == "aboutPage" && _type == "aboutPage"][0]{
  title,
  bio,
  "resumeUrl": resume.asset->url,
  experience[]{role, company, period, current, concurrent, label, summary, points},
  certifications[]{name, issuer, year},
  education[]{school, degree, year}
}`;

/**
 * Merge a raw Sanity about document with bundled defaults so partial edits or
 * missing sections never break the page. Lists fall back only when Sanity
 * returns nothing at all, so intentionally emptied sections stay empty.
 */
export function resolveAbout(
  raw: Partial<AboutContent> | null | undefined,
): AboutContent {
  if (!raw) return DEFAULT_ABOUT;

  return {
    title: raw.title?.trim() || DEFAULT_ABOUT.title,
    bio: raw.bio?.trim() || DEFAULT_ABOUT.bio,
    resumeUrl: raw.resumeUrl || undefined,
    experience: raw.experience?.length ? raw.experience : DEFAULT_ABOUT.experience,
    certifications: raw.certifications?.length
      ? raw.certifications
      : DEFAULT_ABOUT.certifications,
    education: raw.education ?? DEFAULT_ABOUT.education,
  };
}

/** Fetch the published about page from Sanity with bundled fallback. */
export async function getAbout(): Promise<AboutContent> {
  const result = await fetchSanity<Partial<AboutContent>>(ABOUT_QUERY, 'about page');
  return resolveAbout(result);
}
