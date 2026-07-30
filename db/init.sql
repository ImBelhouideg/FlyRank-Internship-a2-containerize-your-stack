CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT false
);

-- Same 3 seed tasks as the original A1 in-memory version, so behavior matches.
INSERT INTO tasks (title, done)
SELECT * FROM (VALUES
  ('Buy milk', false),
  ('Write report', false),
  ('Walk the dog', true)
) AS seed(title, done)
WHERE NOT EXISTS (SELECT 1 FROM tasks);
