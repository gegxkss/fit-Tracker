-- PostgreSQL schema for FitTracker

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR NOT NULL UNIQUE,
    username VARCHAR NOT NULL,
    password_hash VARCHAR NOT NULL,
    role VARCHAR NOT NULL DEFAULT 'user',
    birth_date DATE,
    height_cm DECIMAL,
    gender VARCHAR,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS goals (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    goal_type VARCHAR NOT NULL,
    target_weight_kg DECIMAL,
    target_calories_per_day INT,
    target_date DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS body_measurements (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date DATE NOT NULL,
    weight_kg DECIMAL NOT NULL,
    chest_cm DECIMAL,
    waist_cm DECIMAL,
    hips_cm DECIMAL,
    notes TEXT
);

CREATE TABLE IF NOT EXISTS exercises (
    id SERIAL PRIMARY KEY,
    name VARCHAR NOT NULL UNIQUE,
    description TEXT,
    photo VARCHAR,
    is_bodyweight BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS muscle_groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR NOT NULL UNIQUE,
    deleted_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exercise_muscle_group (
    id SERIAL PRIMARY KEY,
    exercise_id INT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    muscle_group_id INT NOT NULL REFERENCES muscle_groups(id) ON DELETE CASCADE,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS workout_templates (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    description TEXT,
    is_official BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS template_exercises (
    id SERIAL PRIMARY KEY,
    template_id INT NOT NULL REFERENCES workout_templates(id) ON DELETE CASCADE,
    exercise_id INT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    sets_planned INT NOT NULL,
    reps_planned INT NOT NULL,
    rest_sec INT NOT NULL,
    order_index INT NOT NULL
);

CREATE TABLE IF NOT EXISTS workout_sessions (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    template_id INT REFERENCES workout_templates(id) ON DELETE SET NULL,
    template_name VARCHAR NOT NULL,
    started_at TIMESTAMP NOT NULL,
    duration_min INT,
    mood INT,
    completed_at TIMESTAMP,
    notes TEXT
);

ALTER TABLE workout_sessions ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP;

CREATE TABLE IF NOT EXISTS workout_sets (
    id SERIAL PRIMARY KEY,
    workout_log_id INT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercise_id INT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    set_number INT NOT NULL,
    weight_kg DECIMAL,
    reps_done INT,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS food_products (
    id SERIAL PRIMARY KEY,
    name VARCHAR NOT NULL,
    calories_per_100g DECIMAL NOT NULL,
    proteins_per_100g DECIMAL NOT NULL,
    fats_per_100g DECIMAL NOT NULL,
    carbs_per_100g DECIMAL NOT NULL
);

CREATE TABLE IF NOT EXISTS meals (
    id SERIAL PRIMARY KEY,
    name VARCHAR NOT NULL,
    order_index INT NOT NULL
);

CREATE TABLE IF NOT EXISTS recipes (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    instructions TEXT,
    total_weight_g INT,
    total_calories DECIMAL
);

CREATE TABLE IF NOT EXISTS recipe_ingredients (
    id SERIAL PRIMARY KEY,
    recipe_id INT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES food_products(id) ON DELETE CASCADE,
    weight_g INT NOT NULL
);

CREATE TABLE IF NOT EXISTS food_diary_days (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS diary_entries (
    id SERIAL PRIMARY KEY,
    log_id INT NOT NULL REFERENCES food_diary_days(id) ON DELETE CASCADE,
    meal_id INT REFERENCES meals(id) ON DELETE SET NULL,
    product_id INT REFERENCES food_products(id) ON DELETE SET NULL,
    recipe_id INT REFERENCES recipes(id) ON DELETE SET NULL,
    amount_g INT NOT NULL
);


INSERT INTO users (email, username, password_hash, birth_date, height_cm, gender)
VALUES ('demo@fittracker.com', 'Demo Trainer', 'demo:cc36c894532d7e962b797a3c17b0ee4eff682b6da63f3e82ea81b46d4c7084b1', '1990-01-01', 175, 'male')
ON CONFLICT (email) DO NOTHING;

INSERT INTO muscle_groups (name)
VALUES
  ('Грудь'),
  ('Ноги'),
  ('Спина'),
  ('Плечи'),
  ('Бицепс'),
  ('Трицепс'),
  ('Пресс')
ON CONFLICT (name) DO NOTHING;

INSERT INTO exercises (name, description, photo, is_bodyweight)
VALUES
  ('Жим штанги лежа', 'Базовое упражнение для развития грудных мышц', '', FALSE),
  ('Приседания со штангой', 'Базовое упражнение для развития ног', '', FALSE),
  ('Становая тяга', 'Базовое упражнение для развития спины и ягодиц', '', FALSE),
  ('Подтягивания', 'Упражнение для развития спины и бицепса', '', TRUE)
ON CONFLICT (name) DO NOTHING;

INSERT INTO exercise_muscle_group (exercise_id, muscle_group_id, is_primary)
SELECT e.id, mg.id, TRUE
FROM exercises e
JOIN muscle_groups mg ON mg.name = 'Грудь'
WHERE e.name = 'Жим штанги лежа'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_muscle_group (exercise_id, muscle_group_id, is_primary)
SELECT e.id, mg.id, TRUE
FROM exercises e
JOIN muscle_groups mg ON mg.name = 'Ноги'
WHERE e.name = 'Приседания со штангой'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_muscle_group (exercise_id, muscle_group_id, is_primary)
SELECT e.id, mg.id, TRUE
FROM exercises e
JOIN muscle_groups mg ON mg.name = 'Спина'
WHERE e.name = 'Становая тяга'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_muscle_group (exercise_id, muscle_group_id, is_primary)
SELECT e.id, mg.id, TRUE
FROM exercises e
JOIN muscle_groups mg ON mg.name = 'Спина'
WHERE e.name = 'Подтягивания'
ON CONFLICT DO NOTHING;

INSERT INTO users (email, username, password_hash, role)
VALUES (
  'admin@fittracker.com',
  'Администратор',
  'admin:1eb1afa20dc454d6ef3b6dc6abcbd7dca7e519b698fdf073f4625ded09d74807',
  'admin'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO workout_templates (user_id, name, description, is_official)
SELECT u.id, 'Новичковая программа', 'Сбалансированная трехдневная программа для начала тренировок', TRUE
FROM users u
WHERE u.email = 'demo@fittracker.com'
ON CONFLICT DO NOTHING;

INSERT INTO template_exercises (template_id, exercise_id, sets_planned, reps_planned, rest_sec, order_index)
SELECT t.id, e.id, 4, 10, 90, 1
FROM workout_templates t
JOIN exercises e ON e.name = 'Жим штанги лежа'
WHERE t.name = 'Новичковая программа'
ON CONFLICT DO NOTHING;

INSERT INTO template_exercises (template_id, exercise_id, sets_planned, reps_planned, rest_sec, order_index)
SELECT t.id, e.id, 4, 10, 120, 2
FROM workout_templates t
JOIN exercises e ON e.name = 'Приседания со штангой'
WHERE t.name = 'Новичковая программа'
ON CONFLICT DO NOTHING;

INSERT INTO workout_templates (user_id, name, description, is_official)
SELECT u.id, 'Силовая неделя', 'Короткая программа для роста силы и стабильности', TRUE
FROM users u
WHERE u.email = 'demo@fittracker.com'
ON CONFLICT DO NOTHING;

INSERT INTO template_exercises (template_id, exercise_id, sets_planned, reps_planned, rest_sec, order_index)
SELECT t.id, e.id, 5, 5, 120, 1
FROM workout_templates t
JOIN exercises e ON e.name = 'Становая тяга'
WHERE t.name = 'Силовая неделя'
ON CONFLICT DO NOTHING;

INSERT INTO template_exercises (template_id, exercise_id, sets_planned, reps_planned, rest_sec, order_index)
SELECT t.id, e.id, 4, 8, 90, 2
FROM workout_templates t
JOIN exercises e ON e.name = 'Подтягивания'
WHERE t.name = 'Силовая неделя'
ON CONFLICT DO NOTHING;
