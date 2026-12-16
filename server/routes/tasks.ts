import { Router } from 'express'
import { ServiceError } from '../services/columns.ts'
import {
  createTask,
  deleteTask,
  getHistory,
  listTasks,
  moveTask,
  updateTask,
} from '../services/tasks.ts'

export const tasksRouter = Router()

function parsePositiveInt(raw: unknown, code: string, message: string): number {
  const n = Number(raw)
  if (raw === undefined || raw === '' || !Number.isInteger(n) || n < 1) {
    throw new ServiceError(400, code, message)
  }
  return n
}

const parseId = (raw: unknown) => parsePositiveInt(raw, 'INVALID_ID', 'Invalid task id')

tasksRouter.get('/', (req, res) => {
  const projectId = parsePositiveInt(req.query.projectId, 'INVALID_PROJECT', 'projectId is required')
  res.json(listTasks(projectId))
})

tasksRouter.post('/', (req, res) => {
  const projectId = parsePositiveInt(req.body?.projectId, 'INVALID_PROJECT', 'projectId is required')
  res.status(201).json(createTask(projectId, req.body?.title, req.body?.description))
})

tasksRouter.patch('/:id', (req, res) => {
  res.json(updateTask(parseId(req.params.id), req.body?.title, req.body?.description))
})

tasksRouter.patch('/:id/move', (req, res) => {
  res.json(moveTask(parseId(req.params.id), req.body?.columnId))
})

tasksRouter.get('/:id/history', (req, res) => {
  res.json(getHistory(parseId(req.params.id)))
})

tasksRouter.delete('/:id', (req, res) => {
  deleteTask(parseId(req.params.id))
  res.status(204).end()
})