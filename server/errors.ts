import type { ErrorRequestHandler } from 'express'
import { ServiceError } from './services/columns.ts'

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ServiceError) {
    res.status(err.status).json({
      code: err.code,
      message: err.message,
      ...(err.roleChange ? { roleChange: err.roleChange } : {}),
    })
    return
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ code: 'INVALID_JSON', message: 'Malformed JSON body' })
    return
  }
  console.error(err)
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Unexpected error' })
}