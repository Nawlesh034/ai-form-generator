"use server"
// All database access for client components goes through these server actions,
// so the browser never talks to Neon directly and the DB URL stays on the server.
import { db } from '@/config'
import { JsonForms, userResponse } from '@/config/schema'
import { auth, currentUser } from '@clerk/nextjs/server'
import { and, desc, eq, inArray } from 'drizzle-orm'
import moment from 'moment'

async function requireEmail() {
  const { userId } = auth()
  if (!userId) throw new Error('Not signed in')
  const user = await currentUser()
  const email = user?.primaryEmailAddress?.emailAddress
  if (!email) throw new Error('No email on account')
  return email
}

const toId = (value) => {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('Invalid form id')
  return id
}

// ---- Owner-only actions ----

export async function getMyForms() {
  const email = await requireEmail()
  return db.select().from(JsonForms)
    .where(eq(JsonForms.CreatedBy, email))
    .orderBy(desc(JsonForms.id))
}

export async function getMyForm(formId) {
  const email = await requireEmail()
  const rows = await db.select().from(JsonForms)
    .where(and(eq(JsonForms.id, toId(formId)), eq(JsonForms.CreatedBy, email)))
  return rows[0] ?? null
}

const UPDATABLE_COLUMNS = ['jsonForm', 'theme', 'enabledSignIn']

export async function updateMyForm(formId, changes) {
  const email = await requireEmail()
  const values = {}
  for (const key of UPDATABLE_COLUMNS) {
    if (changes && key in changes) values[key] = changes[key]
  }
  if (!Object.keys(values).length) throw new Error('Nothing to update')
  const rows = await db.update(JsonForms)
    .set(values)
    .where(and(eq(JsonForms.id, toId(formId)), eq(JsonForms.CreatedBy, email)))
    .returning({ id: JsonForms.id })
  return rows.length > 0
}

export async function deleteMyForm(formId) {
  const email = await requireEmail()
  const rows = await db.delete(JsonForms)
    .where(and(eq(JsonForms.id, toId(formId)), eq(JsonForms.CreatedBy, email)))
    .returning({ id: JsonForms.id })
  return rows.length > 0
}

export async function getMyFormResponseCounts() {
  const email = await requireEmail()
  const forms = await db.select().from(JsonForms).where(eq(JsonForms.CreatedBy, email))
  const ids = forms.map((f) => f.id)
  const responses = ids.length
    ? await db.select({ refForm: userResponse.refForm }).from(userResponse).where(inArray(userResponse.refForm, ids))
    : []
  return { forms, responses }
}

export async function getFormResponses(formId) {
  const email = await requireEmail()
  const id = toId(formId)
  const owned = await db.select({ id: JsonForms.id }).from(JsonForms)
    .where(and(eq(JsonForms.id, id), eq(JsonForms.CreatedBy, email)))
  if (!owned.length) throw new Error('Form not found')
  return db.select().from(userResponse).where(eq(userResponse.refForm, id))
}

// ---- Public actions (live form page) ----

export async function getPublicForm(formId) {
  const rows = await db.select({
    id: JsonForms.id,
    jsonForm: JsonForms.jsonForm,
    theme: JsonForms.theme,
    enabledSignIn: JsonForms.enabledSignIn,
  }).from(JsonForms).where(eq(JsonForms.id, toId(formId)))
  return rows[0] ?? null
}

export async function submitFormResponse(formId, formData) {
  const id = toId(formId)
  const rows = await db.select({ enabledSignIn: JsonForms.enabledSignIn })
    .from(JsonForms).where(eq(JsonForms.id, id))
  if (!rows.length) return { ok: false, error: 'not_found' }

  let createdBy = 'anonymous'
  const { userId } = auth()
  if (userId) {
    const user = await currentUser()
    createdBy = user?.primaryEmailAddress?.emailAddress || 'anonymous'
  } else if (rows[0].enabledSignIn) {
    return { ok: false, error: 'sign_in_required' }
  }

  await db.insert(userResponse).values({
    jsonResponse: JSON.stringify(formData ?? {}),
    CreatedBy: createdBy,
    CreatedAt: moment().format('DD/MM/yyyy'),
    refForm: id,
  })
  return { ok: true }
}
