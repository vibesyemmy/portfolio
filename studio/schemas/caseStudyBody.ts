import {defineField} from 'sanity'

/**
 * The `of` config for the project document's `body` field: standard Portable
 * Text plus every custom case-study block, referenced by name. The block types
 * must be registered in sanity.config.ts for these references to resolve.
 */
export const caseStudyBody = [
  {
    type: 'block',
    styles: [
      {title: 'Normal', value: 'normal'},
      {title: 'Heading 2', value: 'h2'},
      {title: 'Heading 3', value: 'h3'},
      {title: 'Quote', value: 'blockquote'},
    ],
    lists: [
      {title: 'Bullet', value: 'bullet'},
      {title: 'Numbered', value: 'number'},
    ],
    marks: {
      decorators: [
        {title: 'Strong', value: 'strong'},
        {title: 'Emphasis', value: 'em'},
        {title: 'Code', value: 'code'},
      ],
      annotations: [
        defineField({
          name: 'link',
          type: 'object',
          title: 'Link',
          fields: [
            defineField({name: 'href', type: 'url', title: 'URL', validation: (rule) => rule.required()}),
          ],
        }),
      ],
    },
  },
  {type: 'divider'},
  {type: 'mediaFull'},
  {type: 'mediaGrid'},
  {type: 'mediaGallery'},
  {type: 'quote'},
  {type: 'metrics'},
  {type: 'colorPalette'},
  {type: 'typeSpecimen'},
  {type: 'logoGrid'},
  {type: 'storeBadges'},
  {type: 'protoEmbed'},
  {type: 'portrait'},
  {type: 'imagePlaceholder'},
  {type: 'ctaLink'},
]
