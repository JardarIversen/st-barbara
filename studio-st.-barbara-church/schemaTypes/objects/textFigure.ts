import {defineArrayMember, defineField, defineType} from 'sanity'

export const textFigure = defineType({
  name: 'textFigure',
  title: 'Bilder med bildetekst',
  type: 'object',
  fields: [
    defineField({
      name: 'images',
      title: 'Bilder i leserekkefølge',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'image',
          fields: [
            defineField({
              name: 'alt',
              title: 'Alternativ tekst',
              type: 'string',
              validation: (r) => r.required(),
            }),
          ],
        }),
      ],
      validation: (r) => r.required().min(1),
    }),
    defineField({
      name: 'paired',
      title: 'Vis to og to på brede skjermer',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({name: 'caption', title: 'Felles bildetekst', type: 'text', rows: 2}),
  ],
  preview: {
    select: {title: 'caption', media: 'images.0'},
    prepare: ({title, media}) => ({title: title || 'Bilder', media}),
  },
})
