import { useState } from 'react'
import type { Column, Task } from '../../shared/types.ts'

interface Props {
  columns: Column[]
  tasks: Task[]
  readOnly: boolean
  onEdit: (id: number, patch: { title?: string; description?: string }) => void
  onMove: (id: number, columnId: number) => void
  onDelete: (id: number) => void
  onRenameColumn: (id: number, name: string) => void
  onMoveColumn: (id: number, position: number) => void
  onDeleteColumn: (id: number) => void
}

export function Board({ columns, tasks, readOnly, onEdit, onMove, onDelete, onRenameColumn, onMoveColumn, onDeleteColumn }: Props) {
  return (
    <div className="board">
      {columns.map((col, index) => (
        <section key={col.id} className="column">
            <ColumnHeader
            column={col}
            index={index}
            count={columns.length}
            onRename={onRenameColumn}
            onMove={onMoveColumn}
            onDelete={onDeleteColumn}
          />
          {tasks
            .filter((t) => t.column_id === col.id)
            .map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                readOnly={readOnly}
                prev={columns[index - 1]}
                next={columns[index + 1]}
                onEdit={onEdit}
                onMove={onMove}
                onDelete={onDelete}
              />
            ))}
        </section>
      ))}
    </div>
  )
}

interface CardProps {
  task: Task
  readOnly: boolean
  prev?: Column
  next?: Column
  onEdit: Props['onEdit']
  onMove: Props['onMove']
  onDelete: Props['onDelete']
}

function TaskCard({ task, readOnly, prev, next, onEdit, onMove, onDelete }: CardProps) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description)

  const startEdit = () => {
    setTitle(task.title)
    setDescription(task.description)
    setEditing(true)
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (title.trim() === '') return
    onEdit(task.id, { title, description })
    setEditing(false)
  }

  if (editing) {
    return (
      <form className="card" onSubmit={save}>
        <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="card-actions">
          <button type="submit">Save</button>
          <button type="button" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </form>
    )
  }

  return (
    <article className="card">
      <h3>{task.title}</h3>
      {task.description && <p>{task.description}</p>}
      <div className="card-actions">
        <button
          aria-label={prev ? `Move to ${prev.name}` : 'Move left'}
          disabled={readOnly || !prev}
          onClick={() => prev && onMove(task.id, prev.id)}
        >
          ←
        </button>
        <button
          aria-label={next ? `Move to ${next.name}` : 'Move right'}
          disabled={readOnly || !next}
          onClick={() => next && onMove(task.id, next.id)}
        >
          →
        </button>
        <button onClick={startEdit}>Edit</button>
        <button
          onClick={() => {
            if (window.confirm(`Delete "${task.title}"?`)) onDelete(task.id)
          }}
        >
          Delete
        </button>
      </div>
    </article>
  )
}

interface HeaderProps {
  column: Column
  index: number
  count: number
  onRename: (id: number, name: string) => void
  onMove: (id: number, position: number) => void
  onDelete: (id: number) => void
}

function ColumnHeader({ column, index, count, onRename, onMove, onDelete }: HeaderProps) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(column.name)

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim() === '') return
    onRename(column.id, name)
    setEditing(false)
  }

  if (editing) {
    return (
      <form className="inline-form" onSubmit={save}>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit">Save</button>
        <button type="button" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </form>
    )
  }

  return (
    <div className="column-header">
      <h2>{column.name}</h2>
      <div className="card-actions">
        <button
          aria-label={`Move ${column.name} left`}
          disabled={index === 0}
          onClick={() => onMove(column.id, index - 1)}
        >
          ←
        </button>
        <button
          aria-label={`Move ${column.name} right`}
          disabled={index === count - 1}
          onClick={() => onMove(column.id, index + 1)}
        >
          →
        </button>
        <button
          onClick={() => {
            setName(column.name)
            setEditing(true)
          }}
        >
          Rename
        </button>
        <button onClick={() => onDelete(column.id)}>Delete</button>
      </div>
    </div>
  )
}