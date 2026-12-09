import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Match, Tournament } from '../types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://placeholder-project.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const isSupabaseConfigured = (): boolean => {
  return (
    Boolean(process.env.EXPO_PUBLIC_SUPABASE_URL) &&
    process.env.EXPO_PUBLIC_SUPABASE_URL !== 'https://placeholder-project.supabase.co' &&
    Boolean(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) &&
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY !== 'placeholder-anon-key'
  );
};

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

export class SupabaseService {
  /**
   * Get current authenticated user
   */
  static async getCurrentUser() {
    if (!isSupabaseConfigured()) return null;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    } catch {
      return null;
    }
  }

  /**
   * Sync a match to Supabase cloud database
   */
  static async syncMatchToCloud(match: Match): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase credentials not configured' };
    }

    try {
      const user = await this.getCurrentUser();
      const payload = {
        id: match.id,
        user_id: user ? user.id : null,
        title: match.title,
        tournament_id: match.tournamentId,
        tournament_name: match.tournamentName,
        format: match.format,
        total_overs: match.totalOvers,
        status: match.status,
        rules: match.rules,
        team1: match.team1,
        team2: match.team2,
        innings: match.innings,
        winner_team_id: match.winnerTeamId,
        win_margin: match.winMargin,
        win_type: match.winType,
        player_of_match_id: match.playerOfTheMatchId,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('matches')
        .upsert(payload, { onConflict: 'id' });

      if (error) {
        console.error('[Supabase] Sync match error:', error.message);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Unknown network error' };
    }
  }

  /**
   * Sync tournament to Supabase
   */
  static async syncTournamentToCloud(tournament: Tournament): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      const user = await this.getCurrentUser();
      const payload = {
        id: tournament.id,
        user_id: user ? user.id : null,
        name: tournament.name,
        season: tournament.season,
        format: tournament.format,
        status: tournament.status,
        team_ids: tournament.teamIds,
        matches_count: tournament.matchesCount,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('tournaments')
        .upsert(payload, { onConflict: 'id' });

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Fetch user's cloud matches
   */
  static async fetchCloudMatches(): Promise<Match[]> {
    if (!isSupabaseConfigured()) return [];
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error || !data) return [];
      return data as Match[];
    } catch {
      return [];
    }
  }
}
