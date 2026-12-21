import { APIError, type Access, type CollectionConfig } from 'payload'
import { sexOptions } from '@/lib/leadbook-model'

export const staffOnly: Access = ({ req }) => req.user?.collection === 'admins'
export const leadbookAccess = {
  create: staffOnly, read: staffOnly, update: staffOnly, delete: staffOnly,
}

export const trimText = (value: unknown) => typeof value === 'string' ? value.trim() : value

export const Leads: CollectionConfig = {
  slug: 'leads',
  access: leadbookAccess,
  admin: { group: 'Leadbook', useAsTitle: 'name', defaultColumns: ['name', 'contact', 'projects'] },
  hooks: {
    beforeValidate: [({ data }) => {
      if (Array.isArray(data?.projects) && new Set(data.projects).size !== data.projects.length) {
        throw new APIError('Select each project only once.', 400)
      }
      return data
    }],
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 120, hooks: { beforeValidate: [({ value }) => trimText(value)] } },
    { name: 'contact', type: 'text', required: true, maxLength: 160, hooks: { beforeValidate: [({ value }) => trimText(value)] } },
    {
      name: 'age', type: 'number', min: 0, max: 120,
      validate: (value: unknown) => value == null || (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 120) || 'Enter a whole-number age from 0 to 120.',
    },
    { name: 'sex', type: 'select', options: sexOptions.map((option) => ({ ...option })) },
    { name: 'projects', type: 'relationship', relationTo: 'projects', hasMany: true, maxDepth: 1 },
  ],
}
