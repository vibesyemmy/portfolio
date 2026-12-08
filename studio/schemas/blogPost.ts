import {defineField, defineType} from 'sanity'
import {caseStudyBody} from './caseStudyBody'

/**
 * Document schema for a blog post.
 *
 * The editable metadata drives the blog listing and the top of each
 * /blog/[slug] page. The `slug` must match the matching
 * src/content/blog/<slug>.md file name so the .md body can be used as the
 * fallback until the post's Portable Text body is filled in here.
 */
export const blogPost = defineType({
  name: 'blogPost',
  type: 'document',
  title: 'Blog Post',
  orderings: [
    {
      title: 'Newest first',
      name: 'pubDateDesc',
      by: [{field: 'pubDate', direction: 'desc'}],
    },
  ],
  preview: {
    select: {title: 'title', pubDate: 'pubDate', draft: 'draft', media: 'cover'},
    prepare: ({title, pubDate, draft}) => ({
      title: `${title ?? 'Untitled'}${draft ? ' (Draft)' : ''}`,
      subtitle: pubDate,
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
        'Must match the post file name (src/content/blog/<slug>.md) so the body renders.',
      options: {source: 'title'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 3,
      description: 'Shown on the blog card and as the post lead.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'pubDate',
      title: 'Published date',
      type: 'date',
      validation: (rule) => rule.required(),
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
      description: 'Optional. Upload to replace the bundled cover used on the card and post.',
    }),
    defineField({
      name: 'bundledCover',
      title: 'Bundled cover path',
      type: 'string',
      hidden: true,
    }),
    defineField({
      name: 'body',
      title: 'Body',
      type: 'array',
      description:
        'Structured post content. Leave empty to fall back to the matching src/content/blog/<slug>.md file.',
      of: caseStudyBody,
    }),
  ],
})
