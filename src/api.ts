import type { Column, Project, RoleChange, Task, TaskHistory } from '../shared/types.ts'

export class ApiError extends Error {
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

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.code ?? 'UNKNOWN',
      data?.message ?? `Request failed (${res.status})`,
      data?.roleChange,
    )
  }
  return data as T
}

export const api = {
  columns: {
    list: () => request<Column[]>('GET', '/api/columns'),
    create: (name: string) => request<Column>('POST', '/api/columns', { name }),
    rename: (id: number, name: string) => request<Column>('PATCH', `/api/columns/${id}`, { name }),
    move: (id: number, position: number, confirm = false) =>
      request<Column[]>('PATCH', `/api/columns/${id}/move${confirm ? '?confirm=true' : ''}`, { position }),
    remove: (id: number, confirm = false) =>
      request<Column[]>('DELETE', `/api/columns/${id}${confirm ? '?confirm=true' : ''}`),
  },
  projects: {
    list: (includeArchived = false) =>
      request<Project[]>('GET', `/api/projects${includeArchived ? '?includeArchived=true' : ''}`),
    create: (name: string, colour: string) => request<Project>('POST', '/api/projects', { name, colour }),
    update: (id: number, patch: { name?: string; colour?: string }) =>
      request<Project>('PATCH', `/api/projects/${id}`, patch),
    archive: (id: number) => request<Project>('POST', `/api/projects/${id}/archive`),
    unarchive: (id: number) => request<Project>('POST', `/api/projects/${id}/unarchive`),
  },
  tasks: {
    list: (projectId: number) => request<Task[]>('GET', `/api/tasks?projectId=${projectId}`),
    create: (projectId: number, title: string, description = '') =>
      request<Task>('POST', '/api/tasks', { projectId, title, description }),
    update: (id: number, patch: { title?: string; description?: string }) =>
      request<Task>('PATCH', `/api/tasks/${id}`, patch),
    move: (id: number, columnId: number) => request<Task>('PATCH', `/api/tasks/${id}/move`, { columnId }),
    remove: (id: number) => request<void>('DELETE', `/api/tasks/${id}`),
    history: (id: number) => request<TaskHistory[]>('GET', `/api/tasks/${id}/history`),
  },
}