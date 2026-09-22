import { z } from 'zod'
import {
  blocks,
  defineFilters,
  definePaginator,
  defineResource,
  defineSorter,
  fields,
  filters,
  optionsVia,
  submitTo,
  visitTo,
  type ViewDefinition,
} from '@backlit/sdk'

import agents, { agentsLookup } from './agents.ts'
import { repositories } from '../container.ts'
import { rejectWith, dateRangeOf } from './support.ts'
import { taskStatus, taskPriority } from '../enums/main.ts'
import type { TaskRow } from '../types.ts'

/** A follow-up for one agent. */
const tasks = defineResource('tasks', [
  fields.text('id', { label: 'ID' }),
  fields.text('title', { label: 'Task' }),
  fields.text('description', { label: 'Details', inputVariant: 'textarea' }),
  fields.date('dueAt', { label: 'Due', displayVariant: 'datetime', minuteStep: 15 }),
  fields.enum('priority', taskPriority.options, { label: 'Priority', displayVariant: 'badge' }),
  fields.enum('status', taskStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.ref('assignee', () => agents, {
    label: 'Assignee',
    display: 'name',
    inputVariant: optionsVia(agentsLookup, { value: 'id', label: 'name' }),
  }),
  fields.text('subjectLabel', { label: 'About' }),
  fields.date('completedAt', { label: 'Done', displayVariant: 'relative' }),
])

const agentOptions = (await repositories.agents.options()).map((agent) => ({
  value: agent.id,
  label: agent.name,
}))

const listFilters = defineFilters([
  filters.text('search').setLabel('Task'),
  filters.select('status', taskStatus.options).setCardinality('many').setLabel('Status'),
  filters.select('priority', taskPriority.options).setCardinality('many').setLabel('Priority'),
  filters.select('assignee', agentOptions).setLabel('Assignee'),
  filters.toggle('mine').setLabel('Only mine'),
  filters.toggle('overdue').setLabel('Overdue'),
  filters.dateRange('due').setLabel('Due'),
])

const listSorter = defineSorter({ columns: tasks.pick('dueAt', 'priority', 'status', 'title') })
const listPaginator = definePaginator({ perPage: 25 })

/** A task row with the subject flattened for the table. */
export function toTaskRow(task: TaskRow) {
  return { ...task, subjectLabel: task.subject?.label ?? null }
}

/* Actions */

const isoTime = z.iso.datetime()

const taskInput = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().nullish(),
  dueAt: isoTime,
  priority: z.enum(taskPriority.values),
  assignee: z.uuid(),
})

const createTask = tasks.action('create', taskInput).use(async (ctx) => {
  try {
    await repositories.tasks.create({
      title: ctx.data.title,
      description: ctx.data.description ?? null,
      dueAt: new Date(ctx.data.dueAt),
      priority: ctx.data.priority,
      status: 'open',
      assigneeId: ctx.data.assignee,
      createdBy: ctx.agent.id,
    })
    const saved = { text: 'Task added.', tone: 'success' } as const
    return ctx.mode === 'page' ? ctx.redirectTo(taskList).notify(saved) : ctx.notify(saved)
  } catch (error) {
    rejectWith(ctx, error)
  }
})

const completeTask = tasks.action('complete', ['id'], z.object({})).use(async (ctx) => {
  const task = await repositories.tasks.complete(ctx.paramValues.id)
  if (task === null) ctx.fail('This task no longer exists.')
  return ctx.refresh().notify({ text: 'Task done.', tone: 'success' })
})

const reopenTask = tasks.action('reopen', ['id'], z.object({})).use(async (ctx) => {
  const task = await repositories.tasks.reopen(ctx.paramValues.id)
  if (task === null) ctx.fail('This task no longer exists.')
  return ctx.refresh().notify({ text: 'Task reopened.', tone: 'neutral' })
})

const snoozeTask = tasks.action('snooze', ['id'], z.object({ dueAt: isoTime })).use(async (ctx) => {
  const task = await repositories.tasks.update(ctx.paramValues.id, {
    dueAt: new Date(ctx.data.dueAt),
  })
  if (task === null) ctx.fail('This task no longer exists.')
  return ctx.refresh().notify({ text: 'Task moved.', tone: 'success' })
})

const reassignTask = tasks.action(
  'reassign',
  ['id'],
  z.object({ assignee: z.uuid() })).use(async (ctx) => {
    const task = await repositories.tasks.update(ctx.paramValues.id, {
      assigneeId: ctx.data.assignee,
    })
    if (task === null) ctx.fail('This task no longer exists.')
    return ctx.refresh().notify({ text: 'Task reassigned.', tone: 'success' })
  })

const deleteTask = tasks.action('delete', ['id'], z.object({})).use(async (ctx) => {
  const deleted = await repositories.tasks.delete(ctx.paramValues.id)
  if (!deleted) ctx.fail('This task no longer exists.')
  return ctx.refresh().notify({ text: 'Task deleted.', tone: 'neutral' })
})

/** The row actions of a task. */
export function taskActions() {
  const open = (row: TaskRow) => row.status === 'open'

  return [
    submitTo(
      completeTask,
      (row: TaskRow) => [row.id],
      (row) => ({ text: 'Done', skip: !open(row) })
    ),
    submitTo(
      reopenTask,
      (row: TaskRow) => [row.id],
      (row) => ({ text: 'Reopen', skip: open(row) })
    ),
    submitTo(
      snoozeTask,
      (row: TaskRow) => [row.id],
      (row) => ({ text: 'Snooze', skip: !open(row) })
    )
      .setDialog({ title: 'Move the due time', submitLabel: 'Move' })
      .setFields([tasks.get('dueAt')]),
    submitTo(reassignTask, (row: TaskRow) => [row.id], { text: 'Reassign' })
      .setDialog({ title: 'Hand the task over', submitLabel: 'Reassign' })
      .setFields([tasks.get('assignee')]),
    submitTo(deleteTask, (row: TaskRow) => [row.id], { text: 'Delete' }).setDialog((row) => ({
      title: `Delete "${row.title}"?`,
      description: 'This cannot be undone.',
      submitLabel: 'Delete task',
    })),
  ]
}

/* Views */

export const taskCreate = tasks.view('create').use((ctx, view) => {
  view.setTitle('New task').setDescription('A follow-up for an agent.')

  const formBuilder = blocks.form(createTask)
  const due = new Date()
  due.setDate(due.getDate() + 1)
  due.setHours(10, 0, 0, 0)

  return formBuilder
    .setContent([
      blocks
        .panel([
          formBuilder
            .fields(
              tasks.get('title'),
              tasks.get('description'),
              tasks.get('dueAt'),
              tasks.get('priority'),
              tasks.get('assignee')
            )
            .peers(['dueAt', 'priority', 'assignee']),
        ])
        .setTitle('Task', { icon: 'availability' }),
    ])
    .withInitialData({
      dueAt: due.toISOString(),
      priority: 'normal',
      assignee: { id: ctx.agent.id, name: ctx.agent.name },
    })
    .setSubmitAction({ label: 'Add task' })
})

// The type is written out because the create action redirects here ([[0121]]).
export const taskList: ViewDefinition<'tasks', 'list', readonly []> = tasks.view(
  'list',
  { filters: listFilters, sorter: listSorter, paginator: listPaginator }).use(async (ctx, view) => {
    view.setTitle('Tasks').setDescription('Follow-ups, soonest due first.')

    const { filters: applied, sorter, paginator } = ctx.parse(view)
    const due = dateRangeOf(applied.due)
    const { rows, total } = await repositories.tasks.list({
      where: {
        ...(applied.search === undefined ? {} : { search: applied.search }),
        ...(applied.status === undefined ? {} : { status: applied.status }),
        ...(applied.priority === undefined ? {} : { priority: applied.priority }),
        ...(applied.mine ? { assigneeId: ctx.agent.id } : {}),
        ...(applied.assignee === undefined || applied.mine ? {} : { assigneeId: applied.assignee }),
        ...(applied.overdue ? { overdue: true } : {}),
        ...(due.from === undefined ? {} : { dueFrom: due.from }),
        ...(due.to === undefined ? {} : { dueTo: due.to }),
      },
      sort: sorter,
      ...paginator,
    })

    return blocks
      .panel([
        blocks
          .list(rows.map(toTaskRow))
          .setFields({
            title: tasks.get('title'),
            description: [tasks.get('subjectLabel'), tasks.get('priority'), tasks.get('assignee')],
            trailing: [
              tasks.get('dueAt').configure({ displayVariant: 'relative' }),
              tasks.get('status'),
            ],
          })
          .setPaginator(view.state.paginator, { total })
          .setRowActions(taskActions()),
      ])
      .setTitle('Follow-ups', { icon: 'availability' })
      .setDescription(`${total} tasks`)
      .setActions([visitTo(taskCreate, [], { text: 'New task', mode: 'drawer' })])
      .setFilters(view.state.filters)
  })

export default tasks
