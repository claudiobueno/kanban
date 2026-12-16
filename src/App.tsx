import { AddColumn } from './components/AddColumn.tsx'
import { AddTask } from './components/AddTask.tsx'
import { Board } from './components/Board.tsx'
import { ProjectBar } from './components/ProjectBar.tsx'
import { useBoard } from './useBoard.ts'
import { RoleChangeDialog } from './components/RoleChangeDialog.tsx'

export default function App() {
  const b = useBoard()

  if (b.loading) return <p>Loading…</p>
  if (b.loadError) return <p role="alert">Error: {b.loadError}</p>

  const project = b.projects.find((p) => p.id === b.projectId) ?? null
  const readOnly = project === null || project.archived

  return (
    <main>
      <h1>Kanban</h1>

      {b.error && (
        <div role="alert" className="error">
          {b.error} <button onClick={b.dismissError}>Dismiss</button>
        </div>
      )}

      <ProjectBar
        projects={b.projects}
        projectId={b.projectId}
        showArchived={b.showArchived}
        onSelect={b.setProjectId}
        onToggleArchived={b.setShowArchived}
        onCreate={b.createProject}
        onUpdate={b.updateProject}
        onArchive={b.setArchived}
      />

      {project === null ? (
        <p>Create a project to get started.</p>
      ) : (
        <>
          {project.archived && <p>This project is archived. Unarchive it to add or move tasks.</p>}
          <AddTask disabled={readOnly} onAdd={b.addTask} />
          <AddColumn onAdd={b.addColumn} />
          {b.tasksLoading ? (
            <p>Loading tasks…</p>
          ) : (
            <Board
              columns={b.columns}
              tasks={b.tasks}
              readOnly={readOnly}
              onEdit={b.editTask}
              onMove={b.moveTask}
              onDelete={b.deleteTask}
              onRenameColumn={b.renameColumn}
              onMoveColumn={b.moveColumn}
              onDeleteColumn={b.deleteColumn}
            />
          )}
        </>
      )}
      {b.pending && (
        <RoleChangeDialog
          roleChange={b.pending.roleChange}
          onConfirm={b.confirmPending}
          onCancel={b.cancelPending}
        />
      )}
    </main>
  )
}