# Kanbam

A local Kanban board: React client, Express API, SQLite storage.

## Requirements

- Node.js 22 or later

## Development

```bash
npm install
npm run dev
```

- Client: http://localhost:5173 (proxies `/api` to the server)
- API: http://127.0.0.1:3001

## Production

```bash
npm run build
npm start
```

Open http://127.0.0.1:3001.

## Data

- SQLite file: `data/kanban.db`, created and migrated on first start.
- To reset: stop the server, then `rm -f data/kanban.db data/kanban.db-wal data/kanban.db-shm`.

## Behaviour

- New tasks start in the first column.
- `started_at` is set the first time a task leaves the first column.
- `completed_at` is set when a task enters the last column, and cleared when it leaves.
- Changing which column is first or last needs confirmation.
- Archiving a project blocks adding and moving tasks.
- Every move is recorded in `task_history`.