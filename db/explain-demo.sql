INSERT INTO tasks (title, done)
SELECT 'Seed task ' || i, false
FROM generate_series(1, 100000) AS i;

EXPLAIN ANALYZE SELECT * FROM tasks WHERE title = 'Seed task 54321';

CREATE INDEX idx_tasks_title ON tasks(title);

EXPLAIN ANALYZE SELECT * FROM tasks WHERE title = 'Seed task 54321';