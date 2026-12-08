import {defineArrayMember, defineField, defineType} from 'sanity'
import {PublicPathInput} from '../components/PublicPathInput'

/**
 * Portable Text object blocks that make up a project case-study body.
 *
 * Each type is registered by name in sanity.config.ts and referenced by name
 * inside the `body` field on the project document. The field names below are
 * the contract shared with the renderer and the MDX fallback migration.
 */

export const divider = defineType({
  name: 'divider',
  type: 'object',
  title: 'Divider',
  // Sanity requires an object type to declare at least one field, so the
  // divider carries a single hidden, unused field and renders via its preview.
  fields: [defineField({name: 'note', title: 'Note', type: 'string', hidden: true})],
  preview: {prepare: () => ({title: '— Divider —'})},
})

export const mediaFull = defineType({
  name: 'mediaFull',
  type: 'object',
  title: 'Full-width media',
  fields: [
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      options: {hotspot: true},
      description: 'Upload an image — it appears as a thumbnail. Use “Public path” only for files in /public.',
    }),
    defineField({
      name: 'src',
      title: 'Public path',
      type: 'string',
      components: {input: PublicPathInput},
      description: 'Alternative to uploading: a path in /public, e.g. /images/projects/poseidon-hero.png',
    }),
    defineField({name: 'alt', type: 'string'}),
    defineField({name: 'caption', type: 'string'}),
    defineField({
      name: 'width',
      type: 'string',
      options: {
        list: [
          {title: 'Content', value: 'content'},
          {title: 'Wide', value: 'wide'},
          {title: 'Full', value: 'full'},
          {title: 'Container', value: 'container'},
        ],
        layout: 'radio',
      },
      initialValue: 'full',
    }),
    defineField({name: 'poster', type: 'string'}),
  ],
  preview: {
    select: {media: 'image', alt: 'alt', caption: 'caption', src: 'src'},
    prepare: ({media, alt, caption, src}) => ({
      media,
      title: 'Full-width media',
      subtitle: caption || alt || src,
    }),
  },
})

export const mediaGrid = defineType({
  name: 'mediaGrid',
  type: 'object',
  title: 'Media grid',
  fields: [
    defineField({
      name: 'cols',
      type: 'number',
      options: {list: [2, 3], layout: 'radio'},
      initialValue: 2,
    }),
    defineField({
      name: 'width',
      type: 'string',
      options: {
        list: [
          {title: 'Content', value: 'content'},
          {title: 'Wide', value: 'wide'},
          {title: 'Full', value: 'full'},
        ],
        layout: 'radio',
      },
      initialValue: 'wide',
    }),
    defineField({
      name: 'items',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'mediaItem',
          type: 'object',
          fields: [
            defineField({name: 'image', title: 'Image', type: 'image', options: {hotspot: true}}),
            defineField({name: 'src', title: 'Public path', type: 'string', components: {input: PublicPathInput}}),
            defineField({name: 'alt', type: 'string'}),
            defineField({name: 'caption', type: 'string'}),
            defineField({name: 'poster', type: 'string'}),
          ],
          preview: {select: {media: 'image', title: 'alt', subtitle: 'caption'}},
        }),
      ],
    }),
  ],
  preview: {
    select: {cols: 'cols', items: 'items'},
    prepare: ({cols, items}) => ({
      title: 'Media grid',
      subtitle: `${Array.isArray(items) ? items.length : 0} items${cols ? ` · ${cols} cols` : ''}`,
    }),
  },
})

export const mediaGallery = defineType({
  name: 'mediaGallery',
  type: 'object',
  title: 'Gallery',
  fields: [
    defineField({
      name: 'width',
      type: 'string',
      options: {
        list: [
          {title: 'Wide', value: 'wide'},
          {title: 'Full', value: 'full'},
        ],
        layout: 'radio',
      },
      initialValue: 'full',
    }),
    defineField({
      name: 'items',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'galleryItem',
          type: 'object',
          fields: [
            defineField({name: 'image', title: 'Image', type: 'image', options: {hotspot: true}}),
            defineField({name: 'src', title: 'Public path', type: 'string', components: {input: PublicPathInput}}),
            defineField({name: 'alt', type: 'string'}),
          ],
          preview: {select: {media: 'image', title: 'alt'}},
        }),
      ],
    }),
  ],
  preview: {
    select: {items: 'items'},
    prepare: ({items}) => ({
      title: 'Gallery',
      subtitle: `${Array.isArray(items) ? items.length : 0} images`,
    }),
  },
})

export const quote = defineType({
  name: 'quote',
  type: 'object',
  title: 'Quote',
  fields: [
    defineField({name: 'text', type: 'text', rows: 3, validation: (rule) => rule.required()}),
    defineField({name: 'cite', type: 'string'}),
  ],
  preview: {
    select: {text: 'text', cite: 'cite'},
    prepare: ({text, cite}) => ({title: 'Quote', subtitle: cite || text}),
  },
})

export const metrics = defineType({
  name: 'metrics',
  type: 'object',
  title: 'Metrics',
  fields: [
    defineField({
      name: 'width',
      type: 'string',
      options: {
        list: [
          {title: 'Content', value: 'content'},
          {title: 'Wide', value: 'wide'},
        ],
        layout: 'radio',
      },
      initialValue: 'wide',
    }),
    defineField({
      name: 'items',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'metricItem',
          type: 'object',
          fields: [
            defineField({name: 'value', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'label', type: 'string', validation: (rule) => rule.required()}),
          ],
          preview: {select: {title: 'value', subtitle: 'label'}},
        }),
      ],
    }),
  ],
  preview: {
    select: {items: 'items'},
    prepare: ({items}) => ({
      title: 'Metrics',
      subtitle: `${Array.isArray(items) ? items.length : 0} metrics`,
    }),
  },
})

export const colorPalette = defineType({
  name: 'colorPalette',
  type: 'object',
  title: 'Color palette',
  fields: [
    defineField({
      name: 'width',
      type: 'string',
      options: {
        list: [
          {title: 'Content', value: 'content'},
          {title: 'Wide', value: 'wide'},
          {title: 'Full', value: 'full'},
        ],
        layout: 'radio',
      },
      initialValue: 'wide',
    }),
    defineField({
      name: 'colors',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'swatch',
          type: 'object',
          fields: [
            defineField({name: 'hex', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'name', type: 'string'}),
          ],
          preview: {select: {title: 'name', subtitle: 'hex'}},
        }),
      ],
    }),
  ],
  preview: {
    select: {colors: 'colors'},
    prepare: ({colors}) => ({
      title: 'Color palette',
      subtitle: `${Array.isArray(colors) ? colors.length : 0} swatches`,
    }),
  },
})

export const typeSpecimen = defineType({
  name: 'typeSpecimen',
  type: 'object',
  title: 'Type specimen',
  fields: [
    defineField({
      name: 'width',
      type: 'string',
      options: {
        list: [
          {title: 'Content', value: 'content'},
          {title: 'Wide', value: 'wide'},
        ],
        layout: 'radio',
      },
      initialValue: 'wide',
    }),
    defineField({
      name: 'items',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'typeItem',
          type: 'object',
          fields: [
            defineField({name: 'name', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'sample', type: 'string'}),
            defineField({name: 'note', type: 'string'}),
            defineField({name: 'font', type: 'string'}),
          ],
          preview: {select: {title: 'name', subtitle: 'note'}},
        }),
      ],
    }),
  ],
  preview: {
    select: {items: 'items'},
    prepare: ({items}) => ({
      title: 'Type specimen',
      subtitle: `${Array.isArray(items) ? items.length : 0} styles`,
    }),
  },
})

export const logoGrid = defineType({
  name: 'logoGrid',
  type: 'object',
  title: 'Logo grid',
  fields: [
    defineField({
      name: 'width',
      type: 'string',
      options: {
        list: [
          {title: 'Content', value: 'content'},
          {title: 'Wide', value: 'wide'},
          {title: 'Full', value: 'full'},
        ],
        layout: 'radio',
      },
      initialValue: 'wide',
    }),
    defineField({
      name: 'items',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'logoItem',
          type: 'object',
          fields: [
            defineField({name: 'image', title: 'Image', type: 'image'}),
            defineField({name: 'src', title: 'Public path', type: 'string', components: {input: PublicPathInput}}),
            defineField({name: 'label', type: 'string'}),
            defineField({name: 'bg', type: 'string'}),
          ],
          preview: {select: {media: 'image', title: 'label', subtitle: 'bg'}},
        }),
      ],
    }),
  ],
  preview: {
    select: {items: 'items'},
    prepare: ({items}) => ({
      title: 'Logo grid',
      subtitle: `${Array.isArray(items) ? items.length : 0} logos`,
    }),
  },
})

export const storeBadges = defineType({
  name: 'storeBadges',
  type: 'object',
  title: 'Store badges',
  fields: [
    defineField({
      name: 'items',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'badgeItem',
          type: 'object',
          fields: [
            defineField({name: 'image', title: 'Image', type: 'image'}),
            defineField({name: 'src', title: 'Public path', type: 'string', components: {input: PublicPathInput}}),
            defineField({name: 'alt', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'caption', type: 'string', validation: (rule) => rule.required()}),
          ],
          preview: {select: {media: 'image', title: 'alt', subtitle: 'caption'}},
        }),
      ],
    }),
  ],
  preview: {
    select: {items: 'items'},
    prepare: ({items}) => ({
      title: 'Store badges',
      subtitle: `${Array.isArray(items) ? items.length : 0} badges`,
    }),
  },
})

export const protoEmbed = defineType({
  name: 'protoEmbed',
  type: 'object',
  title: 'Prototype embed',
  fields: [
    defineField({name: 'src', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'title', type: 'string', initialValue: 'Interactive prototype'}),
    defineField({
      name: 'width',
      type: 'string',
      options: {
        list: [
          {title: 'Content', value: 'content'},
          {title: 'Wide', value: 'wide'},
          {title: 'Full', value: 'full'},
          {title: 'Container', value: 'container'},
        ],
        layout: 'radio',
      },
      initialValue: 'container',
    }),
    defineField({name: 'ratio', type: 'string', initialValue: '16 / 9'}),
    defineField({name: 'caption', type: 'string'}),
  ],
  preview: {
    select: {src: 'src', caption: 'caption'},
    prepare: ({src, caption}) => ({title: 'Prototype embed', subtitle: caption || src}),
  },
})

export const portrait = defineType({
  name: 'portrait',
  type: 'object',
  title: 'Portrait',
  fields: [
    defineField({name: 'image', title: 'Image', type: 'image', options: {hotspot: true}}),
    defineField({name: 'src', title: 'Public path', type: 'string', components: {input: PublicPathInput}}),
    defineField({name: 'alt', type: 'string'}),
    defineField({name: 'caption', type: 'string'}),
  ],
  preview: {
    select: {media: 'image', alt: 'alt', caption: 'caption', src: 'src'},
    prepare: ({media, alt, caption, src}) => ({
      media,
      title: 'Portrait',
      subtitle: caption || alt || src,
    }),
  },
})

export const imagePlaceholder = defineType({
  name: 'imagePlaceholder',
  type: 'object',
  title: 'Image placeholder',
  fields: [
    defineField({name: 'label', type: 'string'}),
    defineField({name: 'desc', type: 'string'}),
    defineField({name: 'caption', type: 'string'}),
  ],
  preview: {
    select: {label: 'label', desc: 'desc'},
    prepare: ({label, desc}) => ({title: 'Image placeholder', subtitle: label || desc}),
  },
})

export const ctaLink = defineType({
  name: 'ctaLink',
  type: 'object',
  title: 'CTA link',
  fields: [
    defineField({name: 'href', type: 'url', validation: (rule) => rule.required()}),
    defineField({name: 'label', type: 'string', validation: (rule) => rule.required()}),
  ],
  preview: {
    select: {label: 'label', href: 'href'},
    prepare: ({label, href}) => ({title: 'CTA link', subtitle: label || href}),
  },
})

/** All custom case-study block types, in registration order. */
export const caseStudyBlockTypes = [
  divider,
  mediaFull,
  mediaGrid,
  mediaGallery,
  quote,
  metrics,
  colorPalette,
  typeSpecimen,
  logoGrid,
  storeBadges,
  protoEmbed,
  portrait,
  imagePlaceholder,
  ctaLink,
]
