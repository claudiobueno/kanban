import { useState } from 'react'

export function AddColumn({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim() === '') return
    onAdd(name)
    setName('')
  }

  return (
    <form className="inline-form" onSubmit={submit}>
      <input placeholder="New column name" value={name} onChange={(e) => setName(e.target.value)} />
      <button type="submit">Add column</button>
    </form>
  )
}