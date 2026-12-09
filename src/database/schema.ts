export const CREATE_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  tournament_id TEXT,
  tournament_name TEXT,
  format TEXT NOT NULL,
  total_overs INTEGER NOT NULL,
  rules_json TEXT NOT NULL,
  team1_json TEXT NOT NULL,
  team2_json TEXT NOT NULL,
  playing_xi1_json TEXT NOT NULL,
  playing_xi2_json TEXT NOT NULL,
  bench1_json TEXT,
  bench2_json TEXT,
  toss_winner_team_id TEXT NOT NULL,
  toss_decision TEXT NOT NULL,
  status TEXT NOT NULL,
  winner_team_id TEXT,
  win_margin INTEGER,
  win_type TEXT,
  player_of_match_id TEXT,
  current_innings_index INTEGER NOT NULL DEFAULT 0,
  sync_status TEXT NOT NULL DEFAULT 'LOCAL',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS innings (
  id TEXT PRIMARY KEY NOT NULL,
  match_id TEXT NOT NULL,
  innings_number INTEGER NOT NULL,
  batting_team_id TEXT NOT NULL,
  bowling_team_id TEXT NOT NULL,
  total_runs INTEGER NOT NULL DEFAULT 0,
  total_wickets INTEGER NOT NULL DEFAULT 0,
  legal_balls INTEGER NOT NULL DEFAULT 0,
  total_overs INTEGER NOT NULL,
  is_completed INTEGER NOT NULL DEFAULT 0,
  current_striker_id TEXT NOT NULL,
  current_non_striker_id TEXT NOT NULL,
  current_bowler_id TEXT NOT NULL,
  batters_json TEXT NOT NULL,
  bowlers_json TEXT NOT NULL,
  extras_json TEXT NOT NULL,
  fall_of_wickets_json TEXT NOT NULL,
  partnerships_json TEXT NOT NULL,
  target_runs INTEGER,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS deliveries (
  id TEXT PRIMARY KEY NOT NULL,
  innings_id TEXT NOT NULL,
  over_number INTEGER NOT NULL,
  ball_number_in_over INTEGER NOT NULL,
  legal_ball_number_in_over INTEGER NOT NULL,
  bowler_id TEXT NOT NULL,
  striker_id TEXT NOT NULL,
  non_striker_id TEXT NOT NULL,
  runs_batter INTEGER NOT NULL,
  runs_extras INTEGER NOT NULL,
  extra_type TEXT NOT NULL,
  is_legal_delivery INTEGER NOT NULL,
  is_wicket INTEGER NOT NULL,
  wicket_type TEXT,
  dismissed_player_id TEXT,
  assisted_player_id TEXT,
  striker_runs_before INTEGER NOT NULL,
  bowler_runs_before INTEGER NOT NULL,
  commentary TEXT NOT NULL,
  timestamp TEXT NOT NULL,
  FOREIGN KEY (innings_id) REFERENCES innings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tournaments (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  season TEXT,
  format TEXT NOT NULL,
  status TEXT NOT NULL,
  team_ids_json TEXT NOT NULL,
  matches_count INTEGER NOT NULL DEFAULT 0,
  sync_status TEXT NOT NULL DEFAULT 'LOCAL',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_teams (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  color TEXT NOT NULL,
  logo_emoji TEXT,
  players_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_queue (
  id TEXT PRIMARY KEY NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  retry_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TEXT NOT NULL
);
`;
