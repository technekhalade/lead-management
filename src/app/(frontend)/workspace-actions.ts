'use server'

import { sexOptions, type LeadRecord, type Project } from '@/lib/leadbook-model'
import { APIError } from 'payload'
import { staffContext } from './workspace-data'

type Result = { ok: true } | { ok: false; message: string }
const fail = (message: string): Result => ({ ok: false, message })
const text = (form: FormData, key: string) => {
  const value = form.get(key)
  return typeof value === 'string' ? value.trim() : ''
}
const validId = (id: unknown) => typeof id === 'string' && id.length > 0 && id.length <= 128

export async function saveRecord(kind: 'lead' | 'project', id: LeadRecord['id'] | Project['id'] | null, form: FormData): Promise<Result> {
  try {
    const session = await staffContext()
    if (!session) return fail('Sign in to save changes.')
    if (id !== null && !validId(id)) return fail('This record could not be identified.')
    const { payload, user } = session
    const options = { overrideAccess: false, user, depth: 0 } as const
    const name = text(form, 'name')
    if (!name || name.length > 120) return fail('Enter a name of up to 120 characters.')
    if (kind === 'project') {
      const data = { name }
      if (id === null) await payload.create({ ...options, collection: 'projects', data })
      else await payload.update({ ...options, collection: 'projects', id, data })
      return { ok: true }
    }
    if (kind !== 'lead') return fail('Unknown record type.')
    const contact = text(form, 'contact')
    if (!contact || contact.length > 160) return fail('Enter contact details of up to 160 characters.')
    const ageText = text(form, 'age')
    const age = ageText ? Number(ageText) : null
    if (age !== null && (!/^\d+$/.test(ageText) || !Number.isInteger(age) || age < 0 || age > 120)) {
      return fail('Enter an age from 0 to 120 or leave it blank.')
    }
    const sexValue = text(form, 'sex')
    const sex = sexOptions.find((option) => option.value === sexValue)?.value ?? null
    if (sexValue && !sex) return fail('Choose a valid option for sex.')
    const submitted = form.getAll('projects')
    const projects = [...new Set(submitted.filter((entry): entry is Project['id'] => validId(entry)))]
    if (projects.length !== submitted.length) return fail('Select valid projects without duplicates.')
    const data = { name, contact, age, sex, projects }
    if (id === null) await payload.create({ ...options, collection: 'leads', data })
    else await payload.update({ ...options, collection: 'leads', id, data })
    return { ok: true }
  } catch (error) {
    if (error instanceof APIError && [400, 409].includes(error.status)) {
      return fail(kind === 'project'
        ? 'Use a valid project name that isn’t already in the workspace.'
        : 'Check the lead details and make sure all selected projects still exist.')
    }
    return fail('Could not save the record. Refresh the workspace and try again.')
  }
}

export async function deleteRecord(kind: 'lead' | 'project', id: LeadRecord['id'] | Project['id']): Promise<Result> {
  try {
    const session = await staffContext()
    if (!session) return fail('Sign in to delete records.')
    if (!validId(id) || (kind !== 'lead' && kind !== 'project')) return fail('This record could not be identified.')
    const { payload, user } = session
    await payload.delete({
      collection: kind === 'lead' ? 'leads' : 'projects',
      id,
      user,
      overrideAccess: false,
      depth: 0,
    })
    return { ok: true }
  } catch (error) {
    if (error instanceof APIError && error.status === 409) return fail('Unlink this project from its leads before deleting it.')
    return fail('Could not delete the record. Refresh the workspace and try again.')
  }
}
