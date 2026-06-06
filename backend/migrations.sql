-- Migrations for existing databases (safe to re-run)

ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR NOT NULL DEFAULT 'user';
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

ALTER TABLE exercises ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

ALTER TABLE muscle_groups ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

ALTER TABLE workout_templates ADD COLUMN IF NOT EXISTS is_official BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE workout_templates ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- Admin account: admin@fittracker.com / admin123
INSERT INTO users (email, username, password_hash, role)
VALUES (
  'admin@fittracker.com',
  'Администратор',
  'admin:1eb1afa20dc454d6ef3b6dc6abcbd7dca7e519b698fdf073f4625ded09d74807',
  'admin'
)
ON CONFLICT (email) DO UPDATE SET role = 'admin', deleted_at = NULL;

-- Mark seeded demo programs as official author programs
UPDATE workout_templates t
SET is_official = TRUE
FROM users u
WHERE t.user_id = u.id AND u.email = 'demo@fittracker.com' AND t.deleted_at IS NULL;
