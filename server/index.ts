import express from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import './db.ts'
import { errorHandler } from './errors.ts'
import { columnsRouter } from './routes/columns.ts'
import { projectsRouter } from './routes/projects.ts'
import { tasksRouter } from './routes/tasks.ts'

const HOST = '127.0.0.1'
const PORT = Number(process.env.PORT ?? 3001)

const app = express()
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/columns', columnsRouter)
app.use('/api/projects', projectsRouter)
app.use('/api/tasks', tasksRouter)
// Serve the built client when present (production).
const distDir = path.resolve(import.meta.dirname, '../dist')
if (existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}
app.use(errorHandler)


app.listen(PORT, HOST, () => {
  console.log(`API listening on http://${HOST}:${PORT}`)
})