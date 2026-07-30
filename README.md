# mini-backend — Task API (A1) + Postgres storage (BE-04)

A1's Task API (`/tasks`, in-memory CRUD) extended with a real Postgres-backed
repository, running alongside the app in Docker Compose. Same fields as A1:
`id`, `title`, `done`.

## Stack

- Node.js / Express
- Postgres 16 (Docker, with a named volume)
- Layering: routes → service → repository (in-memory OR Postgres)

## Setup

```powershell
Copy-Item .env.example .env
docker compose up --build
```

If `.env` doesn't get created, check with `dir .env* -Force` — Windows
sometimes hides a `.txt` extension if the file was made by hand instead of
by `Copy-Item`.

## Test it (PowerShell)

PowerShell's `curl` is an alias for `Invoke-WebRequest`, not real curl — it
prints headers/objects instead of raw JSON and can trigger a security
prompt. Use `Invoke-RestMethod` instead, or call `curl.exe` explicitly.

```powershell
Invoke-RestMethod -Uri http://localhost:3000/
Invoke-RestMethod -Uri http://localhost:3000/health
Invoke-RestMethod -Uri http://localhost:3000/tasks

# Create a task
Invoke-RestMethod -Uri http://localhost:3000/tasks -Method Post `
  -Body (@{title="Buy milk"} | ConvertTo-Json) -ContentType "application/json"

# Update a task
Invoke-RestMethod -Uri http://localhost:3000/tasks/1 -Method Put `
  -Body (@{done=$true} | ConvertTo-Json) -ContentType "application/json"

# Delete a task
Invoke-RestMethod -Uri http://localhost:3000/tasks/1 -Method Delete
```

Equivalent with real curl (note the escaped quotes — PowerShell needs `""`
inside a single-quoted string, not `\"`):

```powershell
curl.exe http://localhost:3000/tasks
curl.exe -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d '{""title"":""Buy milk""}'
```

## Endpoints

| Method | Path | Description | Status codes |
|---|---|---|---|
| GET | `/` | API info | 200 |
| GET | `/health` | Health check | 200 |
| GET | `/tasks` | List all tasks | 200 |
| GET | `/tasks/:id` | Get one task | 200, 404 |
| POST | `/tasks` | Create a task | 201, 400 |
| PUT | `/tasks/:id` | Update a task | 200, 400, 404 |
| DELETE | `/tasks/:id` | Delete a task | 204, 404 |

## Swapping storage: only one file changes

`app.js` picks the repository based on `STORAGE` in `.env`:

```js
const repository =
  process.env.STORAGE === 'postgres'
    ? require('./src/repositories/taskRepository.postgres')
    : require('./src/repositories/taskRepository.memory');
```

Both repositories implement the exact same four methods
(`getAll`, `getById`, `create`, `update`, `remove`) with the same input/output
shapes. `src/services/taskService.js` and `src/routes/tasks.js` import
neither repository directly — they only receive whichever one `app.js` hands
them. **Neither file changed when Postgres was added.** `taskRepository.memory.js`
is the original A1 storage, byte-for-byte the same logic (3 seed tasks,
`Task {id} not found` errors, 400 on missing title).

## Proving persistence

1. Started the stack: `docker compose up --build`
2. Created a task:
   ```powershell
   Invoke-RestMethod -Uri http://localhost:3000/tasks -Method Post `
     -Body (@{title="Buy milk"} | ConvertTo-Json) -ContentType "application/json"
   ```
3. Confirmed it was present: `Invoke-RestMethod -Uri http://localhost:3000/tasks`
   → 4 rows (3 seeded + 1 new).
4. Restarted everything, including the database container:
   ```powershell
   docker compose down
   docker compose up
   ```
   (`down` alone does **not** delete the volume — only `down -v` would. This
   is the real test: stop both containers, start both again, volume stays.)
5. Re-ran `Invoke-RestMethod -Uri http://localhost:3000/tasks` → same 4
   rows, same ids, still there. Data survived the full app + container
   restart.

You can also check the database directly, bypassing the app entirely:

```powershell
docker compose exec db psql -U postgres -d mini_backend -c "SELECT * FROM tasks;"
```

## Files

```
app.js                                   # picks repository, wires everything
src/db.js                                # pg Pool from DATABASE_URL
src/repositories/taskRepository.memory.js    # original A1 storage
src/repositories/taskRepository.postgres.js  # new Postgres storage
src/services/taskService.js              # unchanged business logic
src/routes/tasks.js                      # unchanged routes
db/init.sql                              # creates + seeds the tasks table
docker-compose.yml                       # app + db, one command to run both
Dockerfile                               # builds the app image
.env.example                             # committed template
.env                                     # gitignored, real secrets/config
```

## Environment variables (`.env.example`)

| Variable | Meaning |
|---|---|
| `STORAGE` | `memory` or `postgres` — which repository `app.js` loads |
| `PORT` | Express port (default 3000, matches A1) |
| `DATABASE_URL` | Postgres connection string (`db` as host inside Compose) |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Used by the `db` container on first boot |

## Stretch: Index performance (EXPLAIN ANALYZE)

Seeded the `tasks` table with 100,000 rows, then queried for a single row by
`title` (`WHERE title = 'Seed task 54321'`), before and after adding an index.

**Before index — Seq Scan:**
Seq Scan on tasks (cost=0.00..1632.31 rows=398 width=37) (actual time=7.664..13.198 rows=1 loops=1)
Filter: (title = 'Seed task 54321'::text)
Rows Removed by Filter: 100003
Planning Time: 4.956 ms
Execution Time: 13.217 ms

**After `CREATE INDEX idx_tasks_title ON tasks(title);` — Index Scan:**
Index Scan using idx_tasks_title on tasks (cost=0.42..8.44 rows=1 width=20) (actual time=0.171..0.186 rows=1 loops=1)
Index Cond: (title = 'Seed task 54321'::text)
Planning Time: 0.874 ms
Execution Time: 0.224 ms
**Result:** execution time dropped from 13.2ms to 0.22ms (~59x faster).
Postgres switched from scanning all 100,000 rows (`Seq Scan`, rejecting
100,003 non-matching rows) to jumping straight to the matching row via the
B-tree index (`Index Scan`).

## Stretch: Redis

Added a `redis` service to `docker-compose.yml` (with a healthcheck using
`redis-cli ping`), connected via `REDIS_URL` in `.env`, and added a
`GET /redis-ping` route in `app.js` that calls `redis.ping()`.

**Proof:**
```powershell
Invoke-RestMethod -Uri http://localhost:3000/redis-ping

redis
-----
PONG
```

Redis isn't used for anything functional yet (no caching logic) — this is
just the connection + ping proof requested by the stretch goal. Caching
will be added in Week 4.