import {defineField, defineType} from 'sanity'

/** Singleton schema for the sticky top announcement strip rendered across all pages. */
export const announcementBanner = defineType({
  name: 'announcementBanner',
  type: 'document',
  title: 'Announcement Banner',
  preview: {
    select: {highlight: 'highlight', lead: 'lead', enabled: 'enabled'},
    prepare: ({highlight, lead, enabled}) => ({
      title: [lead, highlight].filter(Boolean).join(' ') || 'Announcement Banner',
      subtitle: enabled === false ? 'Hidden' : 'Visible',
    }),
  },
  fields: [
    defineField({
      name: 'enabled',
      title: 'Show announcement banner',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'tag',
      title: 'Badge tag',
      type: 'string',
      description: 'Short pill label (e.g. "New"). Leave empty to hide the badge.',
      initialValue: 'New',
    }),
    defineField({
      name: 'lead',
      title: 'Lead text',
      type: 'string',
      description: 'Text shown before the bold highlight (e.g. "I launched").',
      initialValue: 'I launched',
    }),
    defineField({
      name: 'highlight',
      title: 'Bold highlight',
      type: 'string',
      description: 'Emphasized product or topic name (e.g. "Kolo").',
      initialValue: 'Kolo',
    }),
    defineField({
      name: 'longText',
      title: 'Desktop suffix',
      type: 'string',
      description: 'Shown on wider screens after the bold highlight.',
      initialValue: '— turn one palette into contrast-safe tokens and code.',
    }),
    defineField({
      name: 'shortText',
      title: 'Mobile suffix',
      type: 'string',
      description: 'Compact suffix shown on screens under 40rem.',
      initialValue: '— the color studio.',
    }),
    defineField({
      name: 'ctaLabel',
      title: 'CTA label',
      type: 'string',
      initialValue: 'Try it free',
    }),
    defineField({
      name: 'href',
      title: 'Link URL',
      type: 'url',
      initialValue: 'https://usekolo.app/',
      validation: (rule) =>
        rule.required().uri({allowRelative: true, scheme: ['https', 'http']}),
    }),
    defineField({
      name: 'openInNewTab',
      title: 'Open in new tab',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'dismissKey',
      title: 'Dismiss storage key',
      type: 'string',
      description:
        'Change this key when publishing a new announcement so returning visitors who dismissed the previous strip see it again.',
      initialValue: 'kolo-banner',
      validation: (rule) => rule.required(),
    }),
  ],
})
