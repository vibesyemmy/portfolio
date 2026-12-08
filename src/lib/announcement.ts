import { fetchSanity } from './sanity';

export interface AnnouncementBanner {
  enabled: boolean;
  tag: string;
  lead: string;
  highlight: string;
  longText: string;
  shortText: string;
  ctaLabel: string;
  href: string;
  openInNewTab: boolean;
  dismissKey: string;
}

export const DEFAULT_ANNOUNCEMENT: AnnouncementBanner = {
  enabled: true,
  tag: 'New',
  lead: 'I launched',
  highlight: 'Kolo',
  longText: '— turn one palette into contrast-safe tokens and code.',
  shortText: '— the color studio.',
  ctaLabel: 'Try it free',
  href: 'https://usekolo.app/',
  openInNewTab: true,
  dismissKey: 'kolo-banner',
};

const ANNOUNCEMENT_QUERY =
  '*[_id == "announcementBanner" && _type == "announcementBanner"][0]{enabled, tag, lead, highlight, longText, shortText, ctaLabel, href, openInNewTab, dismissKey}';

/**
 * Merge a raw Sanity announcement document with bundled defaults so partial
 * edits or missing optional fields never break banner rendering.
 */
export function resolveAnnouncement(
  raw: Partial<AnnouncementBanner> | null | undefined,
): AnnouncementBanner {
  if (!raw) return DEFAULT_ANNOUNCEMENT;

  return {
    enabled: raw.enabled ?? DEFAULT_ANNOUNCEMENT.enabled,
    tag: raw.tag ?? '',
    lead: raw.lead ?? '',
    highlight: raw.highlight ?? '',
    longText: raw.longText ?? '',
    shortText: raw.shortText ?? '',
    ctaLabel: raw.ctaLabel ?? '',
    href: raw.href || DEFAULT_ANNOUNCEMENT.href,
    openInNewTab: raw.openInNewTab ?? DEFAULT_ANNOUNCEMENT.openInNewTab,
    dismissKey: raw.dismissKey?.trim() || DEFAULT_ANNOUNCEMENT.dismissKey,
  };
}

/** Fetch the published announcement banner from Sanity with bundled fallback. */
export async function getAnnouncement(): Promise<AnnouncementBanner> {
  const result = await fetchSanity<Partial<AnnouncementBanner>>(
    ANNOUNCEMENT_QUERY,
    'announcement banner',
  );
  return resolveAnnouncement(result);
}
