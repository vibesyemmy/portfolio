import {defineArrayMember, defineField, defineType} from 'sanity'
import aboutData from '../../src/data/about.json'

/** Singleton schema for the About page: bio, experience timeline, certifications and education. */
export const aboutPage = defineType({
  name: 'aboutPage',
  type: 'document',
  title: 'About Page',
  preview: {prepare: () => ({title: 'About Page'})},
  fields: [
    defineField({
      name: 'title',
      title: 'Page heading',
      type: 'string',
      initialValue: aboutData.title,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'bio',
      title: 'Bio',
      type: 'text',
      rows: 5,
      initialValue: aboutData.bio,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'resume',
      title: 'Résumé (PDF)',
      type: 'file',
      description: 'Optional. When set, the Download résumé button points here.',
      options: {accept: '.pdf'},
    }),
    defineField({
      name: 'experience',
      title: 'Experience',
      type: 'array',
      description: 'Roles in display order (most recent first).',
      initialValue: aboutData.experience.map((item, index) => ({
        ...item,
        _type: 'experienceItem',
        _key: `experience-${index}`,
      })),
      of: [
        defineArrayMember({
          name: 'experienceItem',
          type: 'object',
          fields: [
            defineField({name: 'role', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'company', type: 'string', validation: (rule) => rule.required()}),
            defineField({
              name: 'period',
              title: 'Period',
              type: 'string',
              description: 'e.g. "Sep 2024 to Present".',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'current',
              title: 'Current role',
              type: 'boolean',
              description: 'Highlights the timeline marker.',
              initialValue: false,
            }),
            defineField({
              name: 'concurrent',
              title: 'Concurrent note',
              type: 'string',
              description: 'Optional suffix shown after the period (e.g. an overlapping engagement).',
            }),
            defineField({
              name: 'label',
              title: 'Role label',
              type: 'string',
              description: 'Optional pill beside the role (e.g. "Contract").',
            }),
            defineField({name: 'summary', type: 'text', rows: 3}),
            defineField({
              name: 'points',
              title: 'Highlights',
              type: 'array',
              of: [defineArrayMember({type: 'string'})],
            }),
          ],
          preview: {
            select: {title: 'role', subtitle: 'company'},
          },
        }),
      ],
    }),
    defineField({
      name: 'certifications',
      title: 'Certifications',
      type: 'array',
      initialValue: aboutData.certifications.map((item, index) => ({
        ...item,
        _type: 'certification',
        _key: `certification-${index}`,
      })),
      of: [
        defineArrayMember({
          name: 'certification',
          type: 'object',
          fields: [
            defineField({name: 'name', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'issuer', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'year', type: 'string'}),
          ],
          preview: {
            select: {title: 'name', subtitle: 'issuer'},
          },
        }),
      ],
    }),
    defineField({
      name: 'education',
      title: 'Education',
      type: 'array',
      description: 'Degrees in display order.',
      initialValue: aboutData.education.map((item, index) => ({
        ...item,
        _type: 'educationItem',
        _key: `education-${index}`,
      })),
      of: [
        defineArrayMember({
          name: 'educationItem',
          type: 'object',
          fields: [
            defineField({name: 'school', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'degree', type: 'string'}),
            defineField({name: 'year', type: 'string'}),
          ],
          preview: {select: {title: 'school', subtitle: 'degree'}},
        }),
      ],
    }),
  ],
})
