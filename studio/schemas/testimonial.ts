import {defineField, defineType} from 'sanity'

/** Schema for client and teammate testimonials rendered on the home page. */
export const testimonial = defineType({
  name: 'testimonial',
  type: 'document',
  title: 'Testimonial',
  orderings: [
    {
      title: 'Display order',
      name: 'orderAsc',
      by: [{field: 'order', direction: 'asc'}],
    },
  ],
  preview: {
    select: {author: 'author', role: 'role', company: 'company', draft: 'draft', order: 'order'},
    prepare: ({author, role, company, draft, order}) => ({
      title: `${order ?? '—'}. ${author ?? 'Untitled'}${draft ? ' (Draft)' : ''}`,
      subtitle: [role, company].filter(Boolean).join(' · '),
    }),
  },
  fields: [
    defineField({
      name: 'author',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'role',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'company',
      type: 'string',
    }),
    defineField({
      name: 'quote',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'order',
      type: 'number',
      description: 'Lower numbers appear first.',
      initialValue: 10,
      validation: (rule) => rule.required().integer().min(1),
    }),
    defineField({
      name: 'draft',
      title: 'Hide from site (draft)',
      type: 'boolean',
      initialValue: false,
    }),
  ],
})
