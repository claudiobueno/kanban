import { db } from '../db.ts'
import { ServiceError } from './columns.ts'
import type { Project } from '../../shared/types.ts'

interface ProjectRow {
  id: number
  name: string
  colour: string
  created_at: string
  archived: number
}

const COLOUR_RE = /^#[0-9a-fA-F]{6}$/

function toProject(row: ProjectRow): Project {
  return { ...row, archived: row.archived === 1 }
}

function validateName(name: unknown): string {
  if (typeof name !== 'string' || name.trim() === '') {
    throw new ServiceError(400, 'INVALID_NAME', 'Project name is required')
  }
  return name.trim()
}

function validateColour(colour: unknown): string {
  if (typeof colour !== 'string' || !COLOUR_RE.test(colour)) {
    throw new ServiceError(400, 'INVALID_COLOUR', 'Colour must be a hex value like #3b82f6')
  }
  return colour.toLowerCase()
}

function getRow(id: number): ProjectRow {
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as ProjectRow | undefined
  if (!row) throw new ServiceError(404, 'NOT_FOUND', 'Project not found')
  return row
}

export function listProjects(includeArchived: boolean): Project[] {
  const sql = includeArchived
    ? 'SELECT * FROM projects ORDER BY id'
    : 'SELECT * FROM projects WHERE archived = 0 ORDER BY id'
  return (db.prepare(sql).all() as ProjectRow[]).map(toProject)
}

export function getProject(id: number): Project {
  return toProject(getRow(id))
}

export function createProject(name: unknown, colour: unknown): Project {
  const n = validateName(name)
  const c = validateColour(colour)
  const info = db
    .prepare('INSERT INTO projects (name, colour, created_at) VALUES (?, ?, ?)')
    .run(n, c, new Date().toISOString())
  return getProject(Number(info.lastInsertRowid))
}

export function updateProject(id: number, name: unknown, colour: unknown): Project {
  getRow(id)
  if (name === undefined && colour === undefined) {
    throw new ServiceError(400, 'NOTHING_TO_UPDATE', 'Provide a name or colour')
  }
  const n = name === undefined ? undefined : validateName(name)
  const c = colour === undefined ? undefined : validateColour(colour)
  db.prepare('UPDATE projects SET name = COALESCE(?, name), colour = COALESCE(?, colour) WHERE id = ?')
    .run(n ?? null, c ?? null, id)
  return getProject(id)
}

export function setArchived(id: number, archived: boolean): Project {
  getRow(id)
  db.prepare('UPDATE projects SET archived = ? WHERE id = ?').run(archived ? 1 : 0, id)
  return getProject(id)
}