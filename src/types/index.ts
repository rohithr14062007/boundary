export type MatchFormat = 'T10' | 'T20' | 'ODI' | '100BALL' | 'TEST' | 'CUSTOM';

export type MatchStatus = 'UPCOMING' | 'LIVE' | 'INNINGS_BREAK' | 'COMPLETED' | 'TIED' | 'ABANDONED';

export type TossDecision = 'BAT' | 'BOWL';

export type PlayerRole = 'BATTER' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKET_KEEPER';

export type ExtraType = 'NONE' | 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE' | 'PENALTY';

export type WicketType = 
  | 'BOWLED'
  | 'CAUGHT'
  | 'LBW'
  | 'RUN_OUT'
  | 'STUMPED'
  | 'HIT_WICKET'
  | 'RETIRED_HURT'
  | 'OBSTRUCTING_FIELD'
  | 'TIMED_OUT'
  | 'HIT_BALL_TWICE';

export type SyncStatus = 'LOCAL' | 'PENDING' | 'SYNCED' | 'ERROR';

export interface Player {
  id: string;
  teamId?: string;
  name: string;
  shortName?: string;
  role: PlayerRole;
  avatarUrl?: string;
  isCaptain?: boolean;
  isWicketKeeper?: boolean;
  createdAt?: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  color: string;
  accentColor?: string;
  logoEmoji?: string;
  players?: Player[];
  createdAt?: string;
}

export interface BatterStats {
  playerId: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissal?: string; // e.g. "c Dhoni b Bumrah" or "run out (Jadeja)"
  dismissalType?: WicketType;
  dismissedByBowlerId?: string;
  assistedByPlayerId?: string;
  battingOrder: number;
}

export interface BowlerStats {
  playerId: string;
  name: string;
  overs: number; // e.g. 3.4
  ballsBowled: number; // legal balls count
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
  dots: number;
}

export interface ExtrasBreakdown {
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  penalties: number;
  total: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  over: string; // e.g. "5.3"
  playerOutId: string;
  playerOutName: string;
}

export interface Partnership {
  batter1Id: string;
  batter1Name: string;
  batter1Runs: number;
  batter2Id: string;
  batter2Name: string;
  batter2Runs: number;
  totalRuns: number;
  balls: number;
  isCurrent: boolean;
}

export interface OverSummary {
  overNumber: number; // 1-indexed (Over 1, Over 2)
  bowlerId: string;
  bowlerName: string;
  runsInOver: number;
  wicketsInOver: number;
  ballDeliveries: Delivery[];
}

export interface Delivery {
  id: string;
  inningsId: string;
  overNumber: number; // 0-indexed internally (0 = 1st over)
  ballNumberInOver: number; // 1-indexed total balls including extras
  legalBallNumberInOver: number; // 1-6
  bowlerId: string;
  strikerId: string;
  nonStrikerId: string;
  runsBatter: number;
  runsExtras: number;
  extraType: ExtraType;
  isLegalDelivery: boolean;
  isWicket: boolean;
  wicketType?: WicketType;
  dismissedPlayerId?: string;
  assistedPlayerId?: string;
  assistedPlayerName?: string;
  newBatterId?: string;
  newBatterName?: string;
  strikerRunsBefore: number;
  bowlerRunsBefore: number;
  commentary: string;
  timestamp: string;
}

export interface InningsState {
  id: string;
  matchId: string;
  inningsNumber: 1 | 2 | 3 | 4;
  battingTeamId: string;
  bowlingTeamId: string;
  totalRuns: number;
  totalWickets: number;
  legalBalls: number;
  totalOvers: number; // e.g. 20
  maxWickets?: number; // default 10 for 11-player XI
  isFreeHit?: boolean; // T20I/ODI Free Hit active for next delivery
  isDeclared?: boolean; // Test match declaration
  isFollowOn?: boolean; // Test match follow-on innings
  dlsRevised?: boolean; // Rain-shortened DLS revised target/overs
  isCompleted: boolean;
  currentStrikerId: string;
  currentNonStrikerId: string;
  currentBowlerId: string;
  batters: Record<string, BatterStats>;
  bowlers: Record<string, BowlerStats>;
  extras: ExtrasBreakdown;
  fallOfWickets: FallOfWicket[];
  deliveries: Delivery[];
  currentPartnership: Partnership;
  completedPartnerships: Partnership[];
  targetRuns?: number;
}

export interface MatchRules {
  wideRuns: number; // default 1
  noBallRuns: number; // default 1
  freeHitOnNoBall: boolean; // default true
  maxOversPerBowler: number;
  ballsPerOver: number; // default 6
}

export interface Match {
  id: string;
  title: string;
  tournamentId?: string;
  tournamentName?: string;
  format: MatchFormat;
  totalOvers: number;
  rules: MatchRules;
  team1: Team;
  team2: Team;
  playingXI1: string[]; // player IDs
  playingXI2: string[]; // player IDs
  bench1: string[];
  bench2: string[];
  tossWinnerTeamId: string;
  tossDecision: TossDecision;
  status: MatchStatus;
  winnerTeamId?: string;
  winMargin?: number;
  winType?: 'RUNS' | 'WICKETS' | 'INNINGS_AND_RUNS' | 'TIE' | 'SUPER_OVER' | 'DRAW' | 'NO_RESULT';
  playerOfTheMatchId?: string;
  currentInningsIndex: number; // 0 for 1st innings, 1 for 2nd innings
  innings: InningsState[];
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Tournament {
  id: string;
  name: string;
  season?: string;
  format: MatchFormat;
  status: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
  teamIds: string[];
  matchesCount: number;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PointsTableRow {
  teamId: string;
  teamName: string;
  shortName: string;
  color: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  netRunRate: number;
  runsScored: number;
  oversFaced: number;
  runsConceded: number;
  oversBowled: number;
}
