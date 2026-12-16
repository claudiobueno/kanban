export interface Project {
  id: number
  name: string
  colour: string
  created_at: string
  archived: boolean
}

export interface Column {
  id: number
  name: string
  position: number
}

export interface Task {
  id: number
  project_id: number
  column_id: number
  title: string
  description: string
  created_at: string
  started_at: string | null
  completed_at: string | null
  updated_at: string
}

export interface TaskHistory {
  id: number
  task_id: number
  from_column_id: number | null
  from_column_name: string | null
  to_column_id: number
  to_column_name: string
  changed_at: string
}

export interface ColumnRef {
  id: number
  name: string
}

export interface RoleChange {
  before: { initial: ColumnRef; final: ColumnRef }
  after: { initial: ColumnRef; final: ColumnRef }
}