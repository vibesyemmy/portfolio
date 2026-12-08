import { describe, expect, it } from 'vitest';
import { DEFAULT_ANNOUNCEMENT, resolveAnnouncement } from './announcement';

describe('resolveAnnouncement', () => {
  it('returns bundled defaults when Sanity returns null', () => {
    expect(resolveAnnouncement(null)).toEqual(DEFAULT_ANNOUNCEMENT);
  });

  it('respects enabled=false and preserves custom copy fields', () => {
    const resolved = resolveAnnouncement({
      enabled: false,
      tag: 'Update',
      lead: 'Read',
      highlight: 'New Case Study',
      longText: '— designing TRACE.',
      shortText: '— TRACE.',
      ctaLabel: 'Read now',
      href: '/work/sabi-trace',
      openInNewTab: false,
      dismissKey: 'trace-launch',
    });

    expect(resolved).toEqual({
      enabled: false,
      tag: 'Update',
      lead: 'Read',
      highlight: 'New Case Study',
      longText: '— designing TRACE.',
      shortText: '— TRACE.',
      ctaLabel: 'Read now',
      href: '/work/sabi-trace',
      openInNewTab: false,
      dismissKey: 'trace-launch',
    });
  });

  it('falls back to default dismissKey and href when blank', () => {
    const resolved = resolveAnnouncement({
      href: '',
      dismissKey: '   ',
      tag: '',
    });

    expect(resolved.href).toBe(DEFAULT_ANNOUNCEMENT.href);
    expect(resolved.dismissKey).toBe(DEFAULT_ANNOUNCEMENT.dismissKey);
    expect(resolved.tag).toBe('');
  });
});
