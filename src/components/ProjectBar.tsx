import { useState } from 'react'
import type { Project } from '../../shared/types.ts'

interface Props {
  projects: Project[]
  projectId: number | null
  showArchived: boolean
  onSelect: (id: number) => void
  onToggleArchived: (value: boolean) => void
  onCreate: (name: string, colour: string) => void
  onUpdate: (id: number, patch: { name?: string; colour?: string }) => void
  onArchive: (id: number, archived: boolean) => void
}

export function ProjectBar(props: Props) {
  const { projects, projectId, showArchived } = props
  const current = projects.find((p) => p.id === projectId) ?? null
  const [mode, setMode] = useState<'none' | 'create' | 'edit'>('none')
  const [name, setName] = useState('')
  const [colour, setColour] = useState('#3b82f6')

  const openCreate = () => {
    setName('')
    setColour('#3b82f6')
    setMode('create')
  }

  const openEdit = () => {
    if (!current) return
    setName(current.name)
    setColour(current.colour)
    setMode('edit')
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim() === '') return
    if (mode === 'create') props.onCreate(name, colour)
    if (mode === 'edit' && current) props.onUpdate(current.id, { name, colour })
    setMode('none')
  }

  return (
    <div className="project-bar">
      <label>
        Project{' '}
        <select
          value={projectId ?? ''}
          onChange={(e) => props.onSelect(Number(e.target.value))}
          disabled={projects.length === 0}
        >
          {projects.length === 0 && <option value="">No projects</option>}
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.archived ? ' (archived)' : ''}
            </option>
          ))}
        </select>
      </label>
      {current && (
        <span className="swatch" style={{ background: current.colour }} title={current.colour} />
      )}

      <button onClick={openCreate}>New project</button>
      {current && <button onClick={openEdit}>Edit</button>}
      {current && (
        <button onClick={() => props.onArchive(current.id, !current.archived)}>
          {current.archived ? 'Unarchive' : 'Archive'}
        </button>
      )}

      <label>
        <input
          type="checkbox"
          checked={showArchived}
          onChange={(e) => props.onToggleArchived(e.target.checked)}
        />{' '}
        Show archived
      </label>

      {mode !== 'none' && (
        <form className="inline-form" onSubmit={submit}>
          <input
            autoFocus
            placeholder="Project name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            type="color"
            aria-label="Colour"
            value={colour}
            onChange={(e) => setColour(e.target.value)}
          />
          <button type="submit">{mode === 'create' ? 'Create' : 'Save'}</button>
          <button type="button" onClick={() => setMode('none')}>
            Cancel
          </button>
        </form>
      )}
    </div>
  )
}