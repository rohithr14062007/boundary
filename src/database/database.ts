import { CREATE_TABLES_SQL } from './schema';
import { Match, InningsState, Delivery, Tournament, Team } from '../types';
import { Platform } from 'react-native';

const WEB_STORAGE_KEY = 'boundary_cricket_web_store_v1';

// Storage cache for web or in-memory fallback
const memoryStore = {
  matches: new Map<string, Match>(),
  tournaments: new Map<string, Tournament>(),
  customTeams: new Map<string, Team>(),
  syncQueue: new Map<string, any>(),
};

let sqliteDb: any = null;

function persistWebStore(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    const payload = {
      matches: Array.from(memoryStore.matches.values()),
      tournaments: Array.from(memoryStore.tournaments.values()),
      customTeams: Array.from(memoryStore.customTeams.values()),
    };
    window.localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(payload));
  } catch (error) {
    console.warn('[Database] Failed to persist web localStorage:', error);
  }
}

function hydrateWebStore(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    const raw = window.localStorage.getItem(WEB_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.matches)) {
      parsed.matches.forEach((m: Match) => memoryStore.matches.set(m.id, m));
    }
    if (Array.isArray(parsed.tournaments)) {
      parsed.tournaments.forEach((t: Tournament) => memoryStore.tournaments.set(t.id, t));
    }
    if (Array.isArray(parsed.customTeams)) {
      parsed.customTeams.forEach((team: Team) => memoryStore.customTeams.set(team.id, team));
    }
  } catch (error) {
    console.warn('[Database] Failed to hydrate web localStorage:', error);
  }
}

export class DatabaseService {
  /**
   * Initialize SQLite database (or LocalStorage on Web)
   */
  static async init(): Promise<void> {
    try {
      if (Platform.OS !== 'web') {
        const SQLite = require('expo-sqlite');
        // Expo SQLite next API
        sqliteDb = await SQLite.openDatabaseAsync('boundary_cricket.db');
        await sqliteDb.execAsync(CREATE_TABLES_SQL);
        console.log('[Database] SQLite initialized successfully');
      } else {
        hydrateWebStore();
        console.log('[Database] Running on Web - LocalStorage persistence active');
      }
    } catch (error) {
      console.warn('[Database] SQLite init error, using fallback:', error);
    }
  }

  /**
   * Save or update match along with its current innings and deliveries
   */
  static async saveMatch(match: Match): Promise<void> {
    memoryStore.matches.set(match.id, match);
    persistWebStore();

    if (!sqliteDb) return;

    try {
      await sqliteDb.runAsync(
        `INSERT OR REPLACE INTO matches (
          id, title, tournament_id, tournament_name, format, total_overs,
          rules_json, team1_json, team2_json, playing_xi1_json, playing_xi2_json,
          bench1_json, bench2_json, toss_winner_team_id, toss_decision, status,
          winner_team_id, win_margin, win_type, player_of_match_id, current_innings_index,
          sync_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          match.id,
          match.title,
          match.tournamentId || null,
          match.tournamentName || null,
          match.format,
          match.totalOvers,
          JSON.stringify(match.rules),
          JSON.stringify(match.team1),
          JSON.stringify(match.team2),
          JSON.stringify(match.playingXI1),
          JSON.stringify(match.playingXI2),
          JSON.stringify(match.bench1 || []),
          JSON.stringify(match.bench2 || []),
          match.tossWinnerTeamId,
          match.tossDecision,
          match.status,
          match.winnerTeamId || null,
          match.winMargin !== undefined ? match.winMargin : null,
          match.winType || null,
          match.playerOfTheMatchId || null,
          match.currentInningsIndex,
          match.syncStatus,
          match.createdAt,
          new Date().toISOString(),
        ]
      );

      // Save each innings
      for (const inn of match.innings) {
        await this.saveInnings(inn);
      }
    } catch (error) {
      console.error('[Database] Failed to save match to SQLite:', error);
    }
  }

  /**
   * Save innings and all associated deliveries
   */
  static async saveInnings(innings: InningsState): Promise<void> {
    if (!sqliteDb) return;

    try {
      await sqliteDb.runAsync(
        `INSERT OR REPLACE INTO innings (
          id, match_id, innings_number, batting_team_id, bowling_team_id,
          total_runs, total_wickets, legal_balls, total_overs, is_completed,
          current_striker_id, current_non_striker_id, current_bowler_id,
          batters_json, bowlers_json, extras_json, fall_of_wickets_json,
          partnerships_json, target_runs, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          innings.id,
          innings.matchId,
          innings.inningsNumber,
          innings.battingTeamId,
          innings.bowlingTeamId,
          innings.totalRuns,
          innings.totalWickets,
          innings.legalBalls,
          innings.totalOvers,
          innings.isCompleted ? 1 : 0,
          innings.currentStrikerId,
          innings.currentNonStrikerId,
          innings.currentBowlerId,
          JSON.stringify(innings.batters),
          JSON.stringify(innings.bowlers),
          JSON.stringify(innings.extras),
          JSON.stringify(innings.fallOfWickets),
          JSON.stringify({
            current: innings.currentPartnership,
            completed: innings.completedPartnerships,
          }),
          innings.targetRuns !== undefined ? innings.targetRuns : null,
          new Date().toISOString(),
        ]
      );

      // Batch save new deliveries
      for (const del of innings.deliveries) {
        await this.saveDelivery(del);
      }
    } catch (error) {
      console.error('[Database] Failed to save innings:', error);
    }
  }

  /**
   * Save single delivery
   */
  static async saveDelivery(del: Delivery): Promise<void> {
    if (!sqliteDb) return;

    try {
      await sqliteDb.runAsync(
        `INSERT OR REPLACE INTO deliveries (
          id, innings_id, over_number, ball_number_in_over, legal_ball_number_in_over,
          bowler_id, striker_id, non_striker_id, runs_batter, runs_extras,
          extra_type, is_legal_delivery, is_wicket, wicket_type, dismissed_player_id,
          assisted_player_id, striker_runs_before, bowler_runs_before, commentary, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          del.id,
          del.inningsId,
          del.overNumber,
          del.ballNumberInOver,
          del.legalBallNumberInOver,
          del.bowlerId,
          del.strikerId,
          del.nonStrikerId,
          del.runsBatter,
          del.runsExtras,
          del.extraType,
          del.isLegalDelivery ? 1 : 0,
          del.isWicket ? 1 : 0,
          del.wicketType || null,
          del.dismissedPlayerId || null,
          del.assistedPlayerId || null,
          del.strikerRunsBefore,
          del.bowlerRunsBefore,
          del.commentary,
          del.timestamp,
        ]
      );
    } catch (error) {
      console.error('[Database] Failed to save delivery:', error);
    }
  }

  /**
   * Load match with full relational data
   */
  static async getMatch(id: string): Promise<Match | null> {
    if (memoryStore.matches.has(id)) {
      return memoryStore.matches.get(id)!;
    }

    if (!sqliteDb) return null;

    try {
      const matchRow: any = await sqliteDb.getFirstAsync(
        'SELECT * FROM matches WHERE id = ?',
        [id]
      );

      if (!matchRow) return null;

      // Load innings
      const inningsRows: any[] = await sqliteDb.getAllAsync(
        'SELECT * FROM innings WHERE match_id = ? ORDER BY innings_number ASC',
        [id]
      );

      const inningsList: InningsState[] = [];

      for (const innRow of inningsRows) {
        // Load deliveries for this innings
        const deliveryRows: any[] = await sqliteDb.getAllAsync(
          'SELECT * FROM deliveries WHERE innings_id = ? ORDER BY over_number ASC, ball_number_in_over ASC',
          [innRow.id]
        );

        const deliveries: Delivery[] = deliveryRows.map((d) => ({
          id: d.id,
          inningsId: d.innings_id,
          overNumber: d.over_number,
          ballNumberInOver: d.ball_number_in_over,
          legalBallNumberInOver: d.legal_ball_number_in_over,
          bowlerId: d.bowler_id,
          strikerId: d.striker_id,
          nonStrikerId: d.non_striker_id,
          runsBatter: d.runs_batter,
          runsExtras: d.runs_extras,
          extraType: d.extra_type,
          isLegalDelivery: d.is_legal_delivery === 1,
          isWicket: d.is_wicket === 1,
          wicketType: d.wicket_type,
          dismissedPlayerId: d.dismissed_player_id,
          assistedPlayerId: d.assisted_player_id,
          strikerRunsBefore: d.striker_runs_before,
          bowlerRunsBefore: d.bowler_runs_before,
          commentary: d.commentary,
          timestamp: d.timestamp,
        }));

        const partnerships = JSON.parse(innRow.partnerships_json || '{"current":null,"completed":[]}');

        inningsList.push({
          id: innRow.id,
          matchId: innRow.match_id,
          inningsNumber: innRow.innings_number,
          battingTeamId: innRow.batting_team_id,
          bowlingTeamId: innRow.bowling_team_id,
          totalRuns: innRow.total_runs,
          totalWickets: innRow.total_wickets,
          legalBalls: innRow.legal_balls,
          totalOvers: innRow.total_overs,
          isCompleted: innRow.is_completed === 1,
          currentStrikerId: innRow.current_striker_id,
          currentNonStrikerId: innRow.current_non_striker_id,
          currentBowlerId: innRow.current_bowler_id,
          batters: JSON.parse(innRow.batters_json || '{}'),
          bowlers: JSON.parse(innRow.bowlers_json || '{}'),
          extras: JSON.parse(innRow.extras_json || '{}'),
          fallOfWickets: JSON.parse(innRow.fall_of_wickets_json || '[]'),
          deliveries,
          currentPartnership: partnerships.current,
          completedPartnerships: partnerships.completed || [],
          targetRuns: innRow.target_runs !== null ? innRow.target_runs : undefined,
        });
      }

      const match: Match = {
        id: matchRow.id,
        title: matchRow.title,
        tournamentId: matchRow.tournament_id,
        tournamentName: matchRow.tournament_name,
        format: matchRow.format,
        totalOvers: matchRow.total_overs,
        rules: JSON.parse(matchRow.rules_json),
        team1: JSON.parse(matchRow.team1_json),
        team2: JSON.parse(matchRow.team2_json),
        playingXI1: JSON.parse(matchRow.playing_xi1_json),
        playingXI2: JSON.parse(matchRow.playing_xi2_json),
        bench1: JSON.parse(matchRow.bench1_json || '[]'),
        bench2: JSON.parse(matchRow.bench2_json || '[]'),
        tossWinnerTeamId: matchRow.toss_winner_team_id,
        tossDecision: matchRow.toss_decision,
        status: matchRow.status,
        winnerTeamId: matchRow.winner_team_id,
        winMargin: matchRow.win_margin,
        winType: matchRow.win_type,
        playerOfTheMatchId: matchRow.player_of_match_id,
        currentInningsIndex: matchRow.current_innings_index,
        innings: inningsList,
        syncStatus: matchRow.sync_status,
        createdAt: matchRow.created_at,
        updatedAt: matchRow.updated_at,
      };

      memoryStore.matches.set(match.id, match);
      return match;
    } catch (error) {
      console.error('[Database] Failed to get match:', error);
      return null;
    }
  }

  /**
   * Get all matches for dashboard and match list
   */
  static async getAllMatches(): Promise<Match[]> {
    if (!sqliteDb) {
      return Array.from(memoryStore.matches.values()).sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    }

    try {
      const matchRows: any[] = await sqliteDb.getAllAsync(
        'SELECT id FROM matches ORDER BY updated_at DESC'
      );
      const matches: Match[] = [];
      for (const row of matchRows) {
        const match = await this.getMatch(row.id);
        if (match) matches.push(match);
      }
      return matches;
    } catch (error) {
      console.error('[Database] Failed to get all matches:', error);
      return Array.from(memoryStore.matches.values());
    }
  }

  /**
   * Delete match
   */
  static async deleteMatch(id: string): Promise<void> {
    memoryStore.matches.delete(id);
    persistWebStore();
    if (!sqliteDb) return;

    try {
      await sqliteDb.runAsync('DELETE FROM matches WHERE id = ?', [id]);
      await sqliteDb.runAsync('DELETE FROM innings WHERE match_id = ?', [id]);
      console.log(`[Database] Deleted match ${id}`);
    } catch (error) {
      console.error('[Database] Failed to delete match:', error);
    }
  }

  /**
   * Save tournament
   */
  static async saveTournament(tournament: Tournament): Promise<void> {
    memoryStore.tournaments.set(tournament.id, tournament);
    persistWebStore();
    if (!sqliteDb) return;

    try {
      await sqliteDb.runAsync(
        `INSERT OR REPLACE INTO tournaments (
          id, name, season, format, status, team_ids_json, matches_count,
          sync_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tournament.id,
          tournament.name,
          tournament.season || null,
          tournament.format,
          tournament.status,
          JSON.stringify(tournament.teamIds),
          tournament.matchesCount,
          tournament.syncStatus,
          tournament.createdAt,
          new Date().toISOString(),
        ]
      );
    } catch (error) {
      console.error('[Database] Failed to save tournament:', error);
    }
  }

  /**
   * Get all tournaments
   */
  static async getAllTournaments(): Promise<Tournament[]> {
    if (!sqliteDb) {
      return Array.from(memoryStore.tournaments.values());
    }

    try {
      const rows: any[] = await sqliteDb.getAllAsync(
        'SELECT * FROM tournaments ORDER BY updated_at DESC'
      );
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        season: r.season,
        format: r.format,
        status: r.status,
        teamIds: JSON.parse(r.team_ids_json || '[]'),
        matchesCount: r.matches_count,
        syncStatus: r.sync_status,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    } catch (error) {
      console.error('[Database] Failed to get tournaments:', error);
      return Array.from(memoryStore.tournaments.values());
    }
  }

  /**
   * Delete a saved tournament record
   */
  static async deleteTournament(id: string): Promise<void> {
    memoryStore.tournaments.delete(id);
    persistWebStore();
    if (!sqliteDb) return;

    try {
      await sqliteDb.runAsync('DELETE FROM tournaments WHERE id = ?', [id]);
    } catch (error) {
      console.error('[Database] Failed to delete tournament:', error);
    }
  }

  /**
   * Save custom team
   */
  static async saveCustomTeam(team: Team): Promise<void> {
    memoryStore.customTeams.set(team.id, team);
    persistWebStore();
    if (!sqliteDb) return;

    try {
      await sqliteDb.runAsync(
        `INSERT OR REPLACE INTO custom_teams (
          id, name, short_name, color, logo_emoji, players_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          team.id,
          team.name,
          team.shortName,
          team.color,
          team.logoEmoji || '🏏',
          JSON.stringify(team.players || []),
          team.createdAt || new Date().toISOString(),
        ]
      );
    } catch (error) {
      console.error('[Database] Failed to save custom team:', error);
    }
  }

  /**
   * Get all custom teams
   */
  static async getCustomTeams(): Promise<Team[]> {
    if (!sqliteDb) {
      return Array.from(memoryStore.customTeams.values());
    }

    try {
      const rows: any[] = await sqliteDb.getAllAsync(
        'SELECT * FROM custom_teams ORDER BY created_at DESC'
      );
      const teams: Team[] = rows.map((r) => ({
        id: r.id,
        name: r.name,
        shortName: r.short_name,
        color: r.color,
        logoEmoji: r.logo_emoji || '🏏',
        players: JSON.parse(r.players_json || '[]'),
        createdAt: r.created_at,
      }));
      teams.forEach((t) => memoryStore.customTeams.set(t.id, t));
      return teams;
    } catch (error) {
      console.error('[Database] Failed to get custom teams:', error);
      return Array.from(memoryStore.customTeams.values());
    }
  }

  /**
   * Delete custom team
   */
  static async deleteCustomTeam(id: string): Promise<void> {
    memoryStore.customTeams.delete(id);
    persistWebStore();
    if (!sqliteDb) return;

    try {
      await sqliteDb.runAsync('DELETE FROM custom_teams WHERE id = ?', [id]);
    } catch (error) {
      console.error('[Database] Failed to delete custom team:', error);
    }
  }
}
