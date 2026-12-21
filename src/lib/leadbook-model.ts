import type { Lead, Project as PayloadProject } from '@/payload-types'

export const sexOptions = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'intersex', label: 'Intersex' },
  { value: 'undisclosed', label: 'Prefer not to say' },
] as const

export type Sex = (typeof sexOptions)[number]['value']
export type Project = Pick<PayloadProject, 'id' | 'name' | 'createdAt'>
export type LeadRecord = Pick<Lead, 'id' | 'name' | 'contact' | 'age' | 'sex' | 'createdAt'> & {
  projectIds: Project['id'][]
}

export type Workspace = {
  status: 'ready' | 'locked' | 'unavailable'
  leads: LeadRecord[]
  projects: Project[]
}
