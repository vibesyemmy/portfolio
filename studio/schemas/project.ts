import {defineArrayMember, defineField, defineType} from 'sanity'
import {caseStudyBody} from './caseStudyBody'

/**
 * Document schema for a project / case study.
 *
 * Phase 1 stores the editable metadata that drives the work listing and the
 * top of each /work/[slug] page. The long-form case-study body still lives in
 * the matching src/content/projects/<slug>.mdx file, so the `slug` here must
 * match that file name. Blank fields fall back to the MDX frontmatter.
 */
export const project = defineType({
  name: 'project',
  type: 'document',
  title: 'Project',
  orderings: [
    {
      title: 'Display order',
      name: 'orderAsc',
      by: [{field: 'order', direction: 'asc'}],
    },
  ],
  preview: {
    select: {title: 'title', order: 'order', kind: 'kind', draft: 'draft', media: 'cover'},
    prepare: ({title, order, kind, draft}) => ({
      title: `${order != null ? `${order}. ` : ''}${title ?? 'Untitled'}${draft ? ' (Draft)' : ''}`,
      subtitle: kind,
    }),
  },
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      description:
        'Must match the case-study file name (src/content/projects/<slug>.mdx) so the body renders.',
      options: {source: 'title'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'summary',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'client', type: 'string'}),
    defineField({
      name: 'role',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'collaborator',
      title: 'Team (with …)',
      type: 'string',
      description: 'Rendered as "with {name}" in the project meta.',
    }),
    defineField({name: 'year', type: 'number', validation: (rule) => rule.integer()}),
    defineField({
      name: 'kind',
      type: 'string',
      options: {
        list: [
          {title: 'Case Study', value: 'case-study'},
          {title: 'Showcase', value: 'showcase'},
          {title: 'Brand Identity', value: 'branding'},
        ],
        layout: 'radio',
      },
      initialValue: 'case-study',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'services',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
    }),
    defineField({
      name: 'tags',
      title: 'Focus tags',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
    }),
    defineField({
      name: 'order',
      type: 'number',
      description: 'Lower numbers appear first in the work listing.',
      initialValue: 10,
      validation: (rule) => rule.required().integer().min(1),
    }),
    defineField({
      name: 'featured',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'draft',
      title: 'Hide from site (draft)',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'cover',
      title: 'Cover image',
      type: 'image',
      description: 'Optional. Upload to replace the bundled cover used in the work listing.',
    }),
    defineField({
      name: 'bundledCover',
      title: 'Bundled cover path',
      type: 'string',
      hidden: true,
    }),
    defineField({
      name: 'liveUrl',
      title: 'Live URL',
      type: 'url',
      validation: (rule) => rule.uri({scheme: ['https', 'http']}),
    }),
    defineField({
      name: 'liveLabel',
      title: 'Live link label',
      type: 'string',
      description: 'CTA text for the live link (e.g. "Try it in Figma"). Defaults to "Visit live".',
    }),
    defineField({
      name: 'body',
      title: 'Case study body',
      type: 'array',
      description:
        'Structured case-study content. Leave empty to fall back to the matching src/content/projects/<slug>.mdx file.',
      of: caseStudyBody,
    }),
  ],
})
