import { Router } from 'express'
import { ServiceError } from '../services/columns.ts'
import {
  createProject,
  getProject,
  listProjects,
  setArchived,
  updateProject,
} from '../services/projects.ts'

export const projectsRouter = Router()

function parseId(raw: string | string[] | undefined): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id < 1) {
    throw new ServiceError(400, 'INVALID_ID', 'Invalid project id')
  }
  return id
}

projectsRouter.get('/', (req, res) => {
  res.json(listProjects(req.query.includeArchived === 'true'))
})

projectsRouter.get('/:id', (req, res) => {
  res.json(getProject(parseId(req.params.id)))
})

projectsRouter.post('/', (req, res) => {
  res.status(201).json(createProject(req.body?.name, req.body?.colour))
})

projectsRouter.patch('/:id', (req, res) => {
  res.json(updateProject(parseId(req.params.id), req.body?.name, req.body?.colour))
})

projectsRouter.post('/:id/archive', (req, res) => {
  res.json(setArchived(parseId(req.params.id), true))
})

projectsRouter.post('/:id/unarchive', (req, res) => {
  res.json(setArchived(parseId(req.params.id), false))
})