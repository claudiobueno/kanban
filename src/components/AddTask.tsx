import { useState } from 'react'

interface Props {
  disabled: boolean
  onAdd: (title: string, description: string) => void
}

export function AddTask({ disabled, onAdd }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (title.trim() === '') return
    onAdd(title, description)
    setTitle('')
    setDescription('')
  }

  return (
    <form className="inline-form" onSubmit={submit}>
      <input
        placeholder="New task title"
        value={title}
        disabled={disabled}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        placeholder="Description (optional)"
        value={description}
        disabled={disabled}
        onChange={(e) => setDescription(e.target.value)}
      />
      <button type="submit" disabled={disabled}>
        Add task
      </button>
    </form>
  )
}