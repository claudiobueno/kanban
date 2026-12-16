import { useCallback, useEffect, useState } from 'react'
import type { Column, Project, RoleChange, Task } from '../shared/types.ts'
import { ApiError, api } from './api.ts'

type PendingRoleChange = {
  roleChange: RoleChange
  message: string
  retry: () => Promise<void>
}

export function useBoard() {
  const [columns, setColumns] = useState<Column[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [projectId, setProjectId] = useState<number | null>(null)
  const [loaded, setLoaded] = useState<{ projectId: number; tasks: Task[] } | null>(null)
  const [showArchived, setShowArchivedState] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingRoleChange | null>(null)


  // Initial load.
  useEffect(() => {
    Promise.all([api.columns.list(), api.projects.list()])
      .then(([cols, projs]) => {
        setColumns(cols)
        setProjects(projs)
        setProjectId(projs[0]?.id ?? null)
      })
      .catch((e: Error) => setLoadError(e.message))
      .finally(() => setLoading(false))
  }, [])

  // Reload tasks whenever the selected project changes.
  useEffect(() => {
    if (projectId === null) return
    let cancelled = false
    api.tasks
      .list(projectId)
      .then((tasks) => {
        if (!cancelled) setLoaded({ projectId, tasks })
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message)
      })
    return () => {
      cancelled = true
    }
  }, [projectId])

  const tasksLoaded = loaded !== null && loaded.projectId === projectId
  const tasks = tasksLoaded ? loaded.tasks : []
  const tasksLoading = projectId !== null && !tasksLoaded

  const run = useCallback(async (fn: () => Promise<void>) => {
    try {
      await fn()
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [])

  const reloadTasks = async () => {
    if (projectId === null) return
    setLoaded({ projectId, tasks: await api.tasks.list(projectId) })
  }

  const reloadProjects = async (includeArchived = showArchived) => {
    const list = await api.projects.list(includeArchived)
    setProjects(list)
    return list
  }

  const refreshAfterColumnChange = async () => {
    setColumns(await api.columns.list())
    await reloadTasks()
  }

  // Runs a column action. On a role-change 409, stores a pending confirmation
  // whose retry repeats the same action with confirm=true.
  const columnAction = (action: (confirm: boolean) => Promise<unknown>) =>
    run(async () => {
      const attempt = async (confirm: boolean): Promise<void> => {
        try {
          await action(confirm)
          await refreshAfterColumnChange()
        } catch (e) {
          if (
            e instanceof ApiError &&
            e.code === 'ROLE_CHANGE_CONFIRMATION_REQUIRED' &&
            e.roleChange
          ) {
            setPending({
              roleChange: e.roleChange,
              message: e.message,
              retry: () => run(() => attempt(true)),
            })
            return
          }
          throw e
        }
      }
      await attempt(false)
    })


  return {
    columns,
    projects,
    projectId,
    setProjectId,
    tasks,
    tasksLoading,
    loading,
    loadError,
    error,
    dismissError: () => setError(null),
    showArchived,

    setShowArchived: (value: boolean) =>
      run(async () => {
        setShowArchivedState(value)
        await reloadProjects(value)
      }),

    createProject: (name: string, colour: string) =>
      run(async () => {
        const p = await api.projects.create(name, colour)
        await reloadProjects()
        setProjectId(p.id)
      }),

    updateProject: (id: number, patch: { name?: string; colour?: string }) =>
      run(async () => {
        await api.projects.update(id, patch)
        await reloadProjects()
      }),

    setArchived: (id: number, archived: boolean) =>
      run(async () => {
        await (archived ? api.projects.archive(id) : api.projects.unarchive(id))
        const list = await reloadProjects()
        if (archived && id === projectId && !list.some((p) => p.id === id)) {
          setProjectId(list[0]?.id ?? null)
        }
      }),

    addTask: (title: string, description: string) =>
      run(async () => {
        if (projectId === null) return
        await api.tasks.create(projectId, title, description)
        await reloadTasks()
      }),

    editTask: (id: number, patch: { title?: string; description?: string }) =>
      run(async () => {
        await api.tasks.update(id, patch)
        await reloadTasks()
      }),

    moveTask: (id: number, columnId: number) =>
      run(async () => {
        await api.tasks.move(id, columnId)
        await reloadTasks()
      }),

    deleteTask: (id: number) =>
      run(async () => {
        await api.tasks.remove(id)
        await reloadTasks()
      }),
    pending,
    cancelPending: () => setPending(null),
    confirmPending: async () => {
      const p = pending
      setPending(null)
      if (p) await p.retry()
    },

    addColumn: (name: string) => columnAction(() => api.columns.create(name)),
    renameColumn: (id: number, name: string) =>
      columnAction(() => api.columns.rename(id, name)),
    moveColumn: (id: number, position: number) =>
      columnAction((confirm) => api.columns.move(id, position, confirm)),
    deleteColumn: (id: number) =>
      columnAction((confirm) => api.columns.remove(id, confirm)),
  }
}