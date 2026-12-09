-- ====================================================================
-- BOUNDARY Cricket App - Supabase Cloud Database Schema & RLS Policies
-- ====================================================================

-- 1. Matches Table
CREATE TABLE IF NOT EXISTS public.matches (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  tournament_id TEXT,
  tournament_name TEXT,
  format TEXT NOT NULL,
  total_overs INTEGER NOT NULL,
  status TEXT NOT NULL,
  rules JSONB NOT NULL,
  team1 JSONB NOT NULL,
  team2 JSONB NOT NULL,
  innings JSONB NOT NULL,
  winner_team_id TEXT,
  win_margin INTEGER,
  win_type TEXT,
  player_of_match_id TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- 2. Tournaments Table
CREATE TABLE IF NOT EXISTS public.tournaments (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  season TEXT,
  format TEXT NOT NULL,
  status TEXT NOT NULL,
  team_ids JSONB NOT NULL,
  matches_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW())
);

-- 3. Row Level Security (RLS)
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;

-- Matches Policies:
-- Users can read their own matches or public guest matches
CREATE POLICY "Users can select own matches"
  ON public.matches
  FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

-- Users can insert matches with their user_id
CREATE POLICY "Users can insert own matches"
  ON public.matches
  FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Users can update only their own matches
CREATE POLICY "Users can update own matches"
  ON public.matches
  FOR UPDATE
  USING (auth.uid() = user_id OR user_id IS NULL)
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Users can delete only their own matches
CREATE POLICY "Users can delete own matches"
  ON public.matches
  FOR DELETE
  USING (auth.uid() = user_id);

-- Tournaments Policies:
CREATE POLICY "Users can select own tournaments"
  ON public.tournaments
  FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert own tournaments"
  ON public.tournaments
  FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can update own tournaments"
  ON public.tournaments
  FOR UPDATE
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can delete own tournaments"
  ON public.tournaments
  FOR DELETE
  USING (auth.uid() = user_id);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_matches_user_id ON public.matches(user_id);
CREATE INDEX IF NOT EXISTS idx_matches_updated_at ON public.matches(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_tournaments_user_id ON public.tournaments(user_id);
