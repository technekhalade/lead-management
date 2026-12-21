import config from '@/payload.config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import type { Workspace } from '@/lib/leadbook-model'

export async function staffContext() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return user?.collection === 'admins' ? { payload, user } : null
}

export async function readWorkspace(): Promise<Workspace> {
  try {
    const session = await staffContext()
    if (!session) return { status: 'locked', leads: [], projects: [] }
    const { payload, user } = session
    const options = { overrideAccess: false, user, depth: 0, pagination: false } as const
    const [leads, projects] = await Promise.all([
      payload.find({ ...options, collection: 'leads', sort: '-createdAt' }),
      payload.find({ ...options, collection: 'projects', sort: 'name' }),
    ])
    return {
      status: 'ready',
      leads: leads.docs.map(({ id, name, contact, age, sex, createdAt, projects }) => ({
        id, name, contact, age, sex, createdAt,
        projectIds: (projects ?? []).map((project) => typeof project === 'object' ? project.id : project),
      })),
      projects: projects.docs.map(({ id, name, createdAt }) => ({ id, name, createdAt })),
    }
  } catch {
    return { status: 'unavailable', leads: [], projects: [] }
  }
}
