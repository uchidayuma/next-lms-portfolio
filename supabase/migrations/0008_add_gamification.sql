-- Add XP and Level columns to users table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS xp INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS level INTEGER DEFAULT 1 NOT NULL;

-- Create a function to calculate level from XP (optional, can be done in app logic, but good to have in DB)
-- Formula: Level = floor(sqrt(XP / 100)) + 1
-- Example: 0 XP = Lvl 1, 100 XP = Lvl 2, 400 XP = Lvl 3, 900 XP = Lvl 4
