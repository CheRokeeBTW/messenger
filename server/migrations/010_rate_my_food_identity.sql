ALTER TABLE users
ADD COLUMN IF NOT EXISTS rate_my_food_id UUID;

CREATE UNIQUE INDEX IF NOT EXISTS users_rate_my_food_id_unique
ON users (rate_my_food_id)
WHERE rate_my_food_id IS NOT NULL;
