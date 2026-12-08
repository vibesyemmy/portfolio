import {defineArrayMember, defineConfig, defineField, defineType} from 'sanity'
import {structureTool} from 'sanity/structure'
import initialApps from '../src/data/dock.json'

const appDock = defineType({
  name: 'appDock',
  type: 'document',
  title: 'App Dock',
  preview: {prepare: () => ({title: 'App Dock'})},
  fields: [
    defineField({
      name: 'apps',
      type: 'array',
      title: 'Apps in display order',
      initialValue: initialApps.map(({icon, ...app}) => ({
        ...app, _type: 'dockApp', _key: app.name.replaceAll(' ', ''), bundledIcon: icon,
      })),
      of: [defineArrayMember({
        name: 'dockApp',
        type: 'object',
        fields: [
          defineField({name: 'name', type: 'string', validation: rule => rule.required()}),
          defineField({name: 'href', title: 'Destination URL', type: 'url', validation: rule => rule.required().uri({scheme: ['https', 'http']})}),
          defineField({name: 'download', title: 'Direct download', type: 'boolean', initialValue: true}),
          defineField({name: 'ariaLabel', title: 'Accessible link label', type: 'string'}),
          defineField({name: 'icon', type: 'image', description: 'Upload an icon to replace the bundled artwork.', validation: rule => rule.custom((image, context) => image?.asset || (context.parent as {bundledIcon?: string})?.bundledIcon ? true : 'Choose an icon.')}),
          defineField({name: 'bundledIcon', type: 'string', hidden: true}),
          defineField({name: 'iconBg', title: 'Icon background', type: 'string', description: 'Six-digit hex color. Leave empty for transparent.', validation: rule => rule.regex(/^#[a-fA-F0-9]{6}$/)}),
        ],
        preview: {select: {title: 'name', subtitle: 'href', media: 'icon'}},
      })],
    }),
  ],
})

export default defineConfig({
  name: 'portfolio',
  title: 'Portfolio',
  basePath: '/studio',
  projectId: 'kd80fuh8',
  dataset: 'production',
  plugins: [
    structureTool({
      structure: S => S.list().title('Portfolio').items([
        S.listItem()
          .id('appDock')
          .title('App Dock')
          .schemaType('appDock')
          .child(S.document().schemaType('appDock').documentId('appDock').title('App Dock')),
      ]),
    }),
  ],
  document: {newDocumentOptions: () => []},
  schema: {types: [appDock]},
})
