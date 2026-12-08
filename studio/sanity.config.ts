import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {aboutPage} from './schemas/aboutPage'
import {appDock} from './schemas/appDock'
import {announcementBanner} from './schemas/announcementBanner'
import {blogPost} from './schemas/blogPost'
import {caseStudyBlockTypes} from './schemas/caseStudyBlocks'
import {project} from './schemas/project'
import {testimonial} from './schemas/testimonial'

const SINGLETON_TYPES = new Set(['aboutPage', 'appDock', 'announcementBanner'])
const SINGLETON_ACTIONS = new Set(['publish', 'discardChanges', 'restore'])

export default defineConfig({
  name: 'portfolio',
  title: 'Portfolio',
  basePath: '/studio',
  projectId: 'kd80fuh8',
  dataset: 'production',
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Portfolio')
          .items([
            S.listItem()
              .id('aboutPage')
              .title('About Page')
              .schemaType('aboutPage')
              .child(S.document().schemaType('aboutPage').documentId('aboutPage').title('About Page')),
            S.listItem()
              .id('appDock')
              .title('App Dock')
              .schemaType('appDock')
              .child(S.document().schemaType('appDock').documentId('appDock').title('App Dock')),
            S.listItem()
              .id('announcementBanner')
              .title('Announcement Banner')
              .schemaType('announcementBanner')
              .child(
                S.document()
                  .schemaType('announcementBanner')
                  .documentId('announcementBanner')
                  .title('Announcement Banner'),
              ),
            S.divider(),
            S.listItem()
              .id('project')
              .title('Projects')
              .schemaType('project')
              .child(
                S.documentTypeList('project')
                  .title('Projects')
                  .defaultOrdering([{field: 'order', direction: 'asc'}]),
              ),
            S.listItem()
              .id('testimonial')
              .title('Testimonials')
              .schemaType('testimonial')
              .child(
                S.documentTypeList('testimonial')
                  .title('Testimonials')
                  .defaultOrdering([{field: 'order', direction: 'asc'}]),
              ),
            S.listItem()
              .id('blogPost')
              .title('Blog')
              .schemaType('blogPost')
              .child(
                S.documentTypeList('blogPost')
                  .title('Blog')
                  .defaultOrdering([{field: 'pubDate', direction: 'desc'}]),
              ),
          ]),
    }),
  ],
  document: {
    newDocumentOptions: (prev, {creationContext}) =>
      creationContext.type === 'global'
        ? prev.filter((item) => !SINGLETON_TYPES.has(item.templateId))
        : prev,
    actions: (prev, context) =>
      SINGLETON_TYPES.has(context.schemaType)
        ? prev.filter(({action}) => action && SINGLETON_ACTIONS.has(action))
        : prev,
  },
  schema: {
    types: [
      aboutPage,
      appDock,
      announcementBanner,
      project,
      testimonial,
      blogPost,
      ...caseStudyBlockTypes,
    ],
  },
})
