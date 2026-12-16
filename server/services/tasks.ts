import { db } from '../db.ts'
import { ServiceError } from './columns.ts'
import type { Column, Task, TaskHistory } from '../../shared/types.ts'

const now = () => new Date().toISOString()

function getTask(id: number): Task {
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Task | undefined
  if (!row) throw new ServiceError(404, 'NOT_FOUND', 'Task not found')
  return row
}

function listColumns(): Column[] {
  return db.prepare('SELECT id, name, position FROM columns ORDER BY position').all() as Column[]
}

function assertProjectActive(projectId: number): void {
  const row = db.prepare('SELECT archived FROM projects WHERE id = ?').get(projectId) as
    | { archived: number }
    | undefined
  if (!row) throw new ServiceError(404, 'PROJECT_NOT_FOUND', 'Project not found')
  if (row.archived === 1) {
    throw new ServiceError(409, 'PROJECT_ARCHIVED', 'Project is archived')
  }
}

function validateTitle(title: unknown): string {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new ServiceError(400, 'INVALID_TITLE', 'Task title is required')
  }
  return title.trim()
}

function validateDescription(description: unknown): string {
  if (typeof description !== 'string') {
    throw new ServiceError(400, 'INVALID_DESCRIPTION', 'Description must be a string')
  }
  return description
}

function insertHistory(
  taskId: number,
  from: Column | null,
  to: Column,
  at: string,
): void {
  db.prepare(
    `INSERT INTO task_history
       (task_id, from_column_id, from_column_name, to_column_id, to_column_name, changed_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(taskId, from?.id ?? null, from?.name ?? null, to.id, to.name, at)
}

export function listTasks(projectId: number): Task[] {
  return db
    .prepare(
      `SELECT t.* FROM tasks t
       JOIN columns c ON c.id = t.column_id
       WHERE t.project_id = ?
       ORDER BY c.position, t.created_at DESC, t.id DESC`,
    )
    .all(projectId) as Task[]
}

export function createTask(projectId: number, title: unknown, description: unknown): Task {
  const t = validateTitle(title)
  const d = description === undefined ? '' : validateDescription(description)

  return db.transaction(() => {
    assertProjectActive(projectId)
    const initial = listColumns()[0]
    const at = now()
    const info = db
      .prepare(
        `INSERT INTO tasks (project_id, column_id, title, description, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(projectId, initial.id, t, d, at, at)
    const id = Number(info.lastInsertRowid)
    insertHistory(id, null, initial, at)
    return getTask(id)
  })()
}

export function updateTask(id: number, title: unknown, description: unknown): Task {
  getTask(id)
  if (title === undefined && description === undefined) {
    throw new ServiceError(400, 'NOTHING_TO_UPDATE', 'Provide a title or description')
  }
  const t = title === undefined ? null : validateTitle(title)
  const d = description === undefined ? null : validateDescription(description)
  db.prepare(
    `UPDATE tasks SET title = COALESCE(?, title), description = COALESCE(?, description),
       updated_at = ? WHERE id = ?`,
  ).run(t, d, now(), id)
  return getTask(id)
}

export function moveTask(id: number, columnId: unknown): Task {
  if (typeof columnId !== 'number' || !Number.isInteger(columnId)) {
    throw new ServiceError(400, 'INVALID_COLUMN', 'columnId must be an integer')
  }

  return db.transaction(() => {
    const task = getTask(id)
    const cols = listColumns()
    const to = cols.find((c) => c.id === columnId)
    if (!to) throw new ServiceError(404, 'COLUMN_NOT_FOUND', 'Column not found')
    const from = cols.find((c) => c.id === task.column_id) ?? null

    // Same column: nothing changes, no history row.
    if (task.column_id === to.id) return task

    assertProjectActive(task.project_id)

    const initialId = cols[0].id
    const finalId = cols[cols.length - 1].id
    const at = now()

    // started_at: set the first time the task leaves the initial column.
    const startedAt =
      task.started_at ?? (task.column_id === initialId ? at : null)
    // completed_at: set on entering the final column, cleared on leaving it.
    const completedAt = to.id === finalId ? at : null

    db.prepare(
      `UPDATE tasks SET column_id = ?, started_at = ?, completed_at = ?, updated_at = ?
       WHERE id = ?`,
    ).run(to.id, startedAt, completedAt, at, id)
    insertHistory(id, from, to, at)
    return getTask(id)
  })()
}

export function deleteTask(id: number): void {
  getTask(id)
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id)
}

export function getHistory(id: number): TaskHistory[] {
  getTask(id)
  return db
    .prepare('SELECT * FROM task_history WHERE task_id = ? ORDER BY changed_at, id')
    .all(id) as TaskHistory[]
}