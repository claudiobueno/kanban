import { Router } from 'express'
import {
  ServiceError,
  createColumn,
  deleteColumn,
  getColumns,
  moveColumn,
  renameColumn,
} from '../services/columns.ts'

export const columnsRouter = Router()

function parseId(raw: string | string[] | undefined): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id < 1) {
    throw new ServiceError(400, 'INVALID_ID', 'Invalid column id')
  }
  return id
}

const isConfirmed = (q: unknown) => q === 'true'

columnsRouter.get('/', (_req, res) => {
  res.json(getColumns())
})

columnsRouter.post('/', (req, res) => {
  res.status(201).json(createColumn(req.body?.name))
})

columnsRouter.patch('/:id', (req, res) => {
  res.json(renameColumn(parseId(req.params.id), req.body?.name))
})

columnsRouter.patch('/:id/move', (req, res) => {
  res.json(moveColumn(parseId(req.params.id), req.body?.position, isConfirmed(req.query.confirm)))
})

columnsRouter.delete('/:id', (req, res) => {
  res.json(deleteColumn(parseId(req.params.id), isConfirmed(req.query.confirm)))
})