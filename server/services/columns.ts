import { db } from '../db.ts'
import type { Column, RoleChange } from '../../shared/types.ts'

export class ServiceError extends Error {
  status: number
  code: string
  roleChange?: RoleChange

  constructor(status: number, code: string, message: string, roleChange?: RoleChange) {
    super(message)
    this.status = status
    this.code = code
    this.roleChange = roleChange
  }
}

function listColumns(): Column[] {
  return db
    .prepare('SELECT id, name, position FROM columns ORDER BY position')
    .all() as Column[]
}

function validateName(name: unknown): string {
  if (typeof name !== 'string' || name.trim() === '') {
    throw new ServiceError(400, 'INVALID_NAME', 'Column name is required')
  }
  return name.trim()
}

// Rewrites positions as 0..n-1 following the given id order.
function renumber(orderedIds: number[]): void {
  const stmt = db.prepare('UPDATE columns SET position = ? WHERE id = ?')
  orderedIds.forEach((id, index) => stmt.run(index, id))
}

function ref(c: Column) {
  return { id: c.id, name: c.name }
}

// Returns null when the initial and final columns are unchanged.
function detectRoleChange(before: Column[], after: Column[]): RoleChange | null {
  const bi = before[0]
  const bf = before[before.length - 1]
  const ai = after[0]
  const af = after[after.length - 1]
  if (bi.id === ai.id && bf.id === af.id) return null
  return {
    before: { initial: ref(bi), final: ref(bf) },
    after: { initial: ref(ai), final: ref(af) },
  }
}

export function getColumns(): Column[] {
  return listColumns()
}

export function createColumn(name: unknown): Column {
  const clean = validateName(name)
  return db.transaction(() => {
    const cols = listColumns()
    // One column: insert after it. Otherwise: immediately before the final column.
    const index = cols.length <= 1 ? cols.length : cols.length - 1
    const info = db
      .prepare('INSERT INTO columns (name, position) VALUES (?, ?)')
      .run(clean, -1)
    const newId = Number(info.lastInsertRowid)
    const ids = cols.map((c) => c.id)
    ids.splice(index, 0, newId)
    renumber(ids)
    return db
      .prepare('SELECT id, name, position FROM columns WHERE id = ?')
      .get(newId) as Column
  })()
}

export function renameColumn(id: number, name: unknown): Column {
  const clean = validateName(name)
  const info = db.prepare('UPDATE columns SET name = ? WHERE id = ?').run(clean, id)
  if (info.changes === 0) throw new ServiceError(404, 'NOT_FOUND', 'Column not found')
  return db
    .prepare('SELECT id, name, position FROM columns WHERE id = ?')
    .get(id) as Column
}

export function moveColumn(id: number, position: unknown, confirm: boolean): Column[] {
  return db.transaction(() => {
    const cols = listColumns()
    if (!cols.some((c) => c.id === id)) {
      throw new ServiceError(404, 'NOT_FOUND', 'Column not found')
    }
    if (
      typeof position !== 'number' ||
      !Number.isInteger(position) ||
      position < 0 ||
      position > cols.length - 1
    ) {
      throw new ServiceError(400, 'INVALID_POSITION', `Position must be an integer from 0 to ${cols.length - 1}`)
    }

    const ids = cols.map((c) => c.id).filter((x) => x !== id)
    ids.splice(position, 0, id)
    const byId = new Map(cols.map((c) => [c.id, c]))
    const after = ids.map((x) => byId.get(x)!)

    const change = detectRoleChange(cols, after)
    if (change && !confirm) {
      throw new ServiceError(409, 'ROLE_CHANGE_CONFIRMATION_REQUIRED', 'This change alters the initial or final column', change)
    }

    renumber(ids)
    return listColumns()
  })()
}

export function deleteColumn(id: number, confirm: boolean): Column[] {
  return db.transaction(() => {
    const cols = listColumns()
    if (!cols.some((c) => c.id === id)) {
      throw new ServiceError(404, 'NOT_FOUND', 'Column not found')
    }
    if (cols.length === 1) {
      throw new ServiceError(409, 'LAST_COLUMN', 'The last remaining column cannot be deleted')
    }

    // Counts every task, including those in archived projects.
    const { count } = db
      .prepare('SELECT COUNT(*) AS count FROM tasks WHERE column_id = ?')
      .get(id) as { count: number }
    if (count > 0) {
      throw new ServiceError(409, 'COLUMN_HAS_TASKS', `Column contains ${count} task(s). Move them first`)
    }

    const after = cols.filter((c) => c.id !== id)
    const change = detectRoleChange(cols, after)
    if (change && !confirm) {
      throw new ServiceError(409, 'ROLE_CHANGE_CONFIRMATION_REQUIRED', 'Deleting this column alters the initial or final column', change)
    }

    db.prepare('DELETE FROM columns WHERE id = ?').run(id)
    renumber(after.map((c) => c.id))
    return listColumns()
  })()
}