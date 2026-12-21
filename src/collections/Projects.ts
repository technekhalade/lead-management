import { APIError, type CollectionConfig } from 'payload'
import { leadbookAccess, trimText } from './Leads'

export const Projects: CollectionConfig = {
  slug: 'projects',
  access: leadbookAccess,
  admin: { group: 'Leadbook', useAsTitle: 'name', defaultColumns: ['name', 'createdAt'] },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true, maxLength: 120, hooks: { beforeValidate: [({ value }) => trimText(value)] } },
  ],
  hooks: {
    beforeDelete: [async ({ id, req }) => {
      const { totalDocs } = await req.payload.count({
        collection: 'leads',
        where: { projects: { equals: id } },
        overrideAccess: false,
        user: req.user,
        req,
      })
      if (totalDocs > 0) {
        throw new APIError('Remove this project from its linked leads before deleting it.', 409)
      }
    }],
  },
}
