import { z } from 'zod'
import { blocks, defineResource, fields } from '@backlit/sdk'

import { rejectWith } from './support.ts'
import { contactKind } from '../enums/main.ts'
import { repositories } from '../container.ts'

/**
 * The people and companies the agency deals with. The list and detail come
 * later; this file holds what leads need: the picker and the create form.
 */
const contacts = defineResource('contacts', [
  fields.text('id', { label: 'ID' }),
  fields.text('name', { label: 'Name' }),
  fields.text('firstName', { label: 'First name' }),
  fields.text('lastName', { label: 'Last name' }),
  fields.text('companyName', { label: 'Company' }),
  fields.enum('kind', contactKind.options, { label: 'Type', inputVariant: 'radio' }),
  fields.text('phone', { label: 'Phone', format: 'phone' }),
  fields.text('email', { label: 'Email', format: 'email' }),
])

/** Contacts by name, phone, or email, for pickers. */
export const contactsLookup = contacts.lookup('picker').use(async (ctx, lookup) =>
  lookup
    .setFields(contacts.pick('id', 'name', 'phone'))
    .withData(await repositories.contacts.search(ctx.searchQuery)))

const contactInput = z.object({
  kind: z.enum(contactKind.values),
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().nullish(),
  companyName: z.string().trim().nullish(),
  phone: z.string().trim().min(10),
  email: z.email().nullish(),
})

/**
 * Adds a contact. From the lead form's picker it opens in a drawer, so the
 * action reports success and the picker refreshes ([[0139]]).
 */
const createContact = contacts.action('create', contactInput).use(async (ctx) => {
  try {
    const contact = await repositories.contacts.create({
      ...ctx.data,
      ownerAgentId: ctx.agent.id,
      createdBy: ctx.agent.id,
    })
    return ctx.notify({ text: `${contact.firstName} was added.`, tone: 'success' })
  } catch (error) {
    rejectWith(ctx, error)
  }
})

export const contactCreate = contacts.view('create').use((_, view) => {
  view.setTitle('New contact').setDescription('Add a person or a company.')

  const formBuilder = blocks.form(createContact)
  const company = formBuilder.when('kind').equals('company')

  return formBuilder
    .setContent([
      blocks
        .panel([
          formBuilder
            .fields(
              contacts.get('kind'),
              contacts.get('firstName'),
              contacts.get('lastName'),
              contacts.get('companyName').revealWhen(company),
              contacts.get('phone'),
              contacts.get('email')
            )
            .peers(['firstName', 'lastName'], ['phone', 'email']),
        ])
        .setTitle('Contact', { icon: 'customers' }),
    ])
    .withInitialData({ kind: 'person' })
    .setSubmitAction({ label: 'Add contact' })
})

export default contacts
