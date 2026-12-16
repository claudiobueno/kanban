import { useEffect, useRef } from 'react'
import type { RoleChange } from '../../shared/types.ts'

interface Props {
  roleChange: RoleChange
  onConfirm: () => void
  onCancel: () => void
}

export function RoleChangeDialog({ roleChange, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const { before, after } = roleChange

  return (
    <dialog ref={ref} onCancel={onCancel} aria-labelledby="role-change-title">
      <h2 id="role-change-title">Change initial or final column?</h2>
      <p>This change affects how new and moved tasks are timestamped.</p>
      <table>
        <thead>
          <tr>
            <th></th>
            <th>Before</th>
            <th>After</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>Initial</th>
            <td>{before.initial?.name ?? '—'}</td>
            <td>{after.initial?.name ?? '—'}</td>
          </tr>
          <tr>
            <th>Final</th>
            <td>{before.final?.name ?? '—'}</td>
            <td>{after.final?.name ?? '—'}</td>
          </tr>
        </tbody>
      </table>
      <p>Existing tasks keep their current timestamps.</p>
      <div className="card-actions">
        <button onClick={onConfirm}>Confirm</button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </dialog>
  )
}