import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, SPACING, RADIUS, SHADOWS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Header } from '../components/Header';
import { MatchCard } from '../components/MatchCard';
import { Match, Team, InningsState } from '../types';
import { DatabaseService } from '../database/database';
import { createSampleLiveMatch, DEMO_TOURNAMENT } from '../services/demoData';
import { TelemetryService } from '../services/telemetryService';
import { confirmAction, showMessage } from '../utils/alerts';

interface HomeScreenProps {
  refreshTrigger?: number;
  onNewMatch: () => void;
  onQuickMatchStarted?: (match: Match) => void;
  onOpenMatch: (matchId: string) => void;
  onOpenTournament: (tournamentId: string) => void;
  onOpenSettings: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  refreshTrigger = 0,
  onNewMatch,
  onQuickMatchStarted,
  onOpenMatch,
  onOpenSettings,
}) => {
  const { colors: theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [matches, setMatches] = useState<Match[]>([]);
  const [customTeams, setCustomTeams] = useState<Team[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'LIVE' | 'COMPLETED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Interactive Virtual Toss Flipper state
  const [tossResult, setTossResult] = useState<'HEADS' | 'TAILS' | null>(null);
  const [tossCount, setTossCount] = useState(0);

  const loadData = async () => {
    const [loadedMatches, loadedTeams] = await Promise.all([
      DatabaseService.getAllMatches(),
      DatabaseService.getCustomTeams(),
    ]);
    setMatches(loadedMatches);
    setCustomTeams(loadedTeams);
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleFlipCoin = () => {
    const outcome = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
    setTossResult(outcome);
    setTossCount((c) => c + 1);
  };

  const handleQuickBlitzMatch = async () => {
    const now = Date.now();
    const buildSquad = (prefix: string, label: string) =>
      Array.from({ length: 11 }, (_, i) => ({
        id: `${prefix}_p${i + 1}`,
        name: `${label} ${i + 1}`,
        shortName: `${label.slice(0, 3).toUpperCase()} ${i + 1}`,
        role: (i < 5 ? 'BATTER' : i === 5 ? 'ALL_ROUNDER' : i === 6 ? 'WICKET_KEEPER' : 'BOWLER') as any,
        isCaptain: i === 0,
        isWicketKeeper: i === 6,
      }));

    const t1: Team = {
      id: `team_${now}_h`,
      name: 'Home XI',
      shortName: 'HOM',
      color: theme.primary,
      logoEmoji: '⚡',
      players: buildSquad(`team_${now}_h`, 'Home'),
      createdAt: new Date().toISOString(),
    };
    const t2: Team = {
      id: `team_${now}_a`,
      name: 'Away XI',
      shortName: 'AWY',
      color: theme.secondary,
      logoEmoji: '🔥',
      players: buildSquad(`team_${now}_a`, 'Away'),
      createdAt: new Date().toISOString(),
    };

    const s1 = t1.players![0];
    const s2 = t1.players![1];
    const b1 = t2.players![10];
    const matchId = `match_${now}`;

    const initialInn: InningsState = {
      id: `inn_${now}_1`,
      matchId,
      inningsNumber: 1,
      battingTeamId: t1.id,
      bowlingTeamId: t2.id,
      totalRuns: 0,
      totalWickets: 0,
      legalBalls: 0,
      totalOvers: 5,
      maxWickets: 10,
      isFreeHit: false,
      isCompleted: false,
      currentStrikerId: s1.id,
      currentNonStrikerId: s2.id,
      currentBowlerId: b1.id,
      batters: {
        [s1.id]: {
          playerId: s1.id,
          name: s1.name,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isOut: false,
          battingOrder: 1,
        },
        [s2.id]: {
          playerId: s2.id,
          name: s2.name,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isOut: false,
          battingOrder: 2,
        },
      },
      bowlers: {
        [b1.id]: {
          playerId: b1.id,
          name: b1.name,
          overs: 0,
          ballsBowled: 0,
          maidens: 0,
          runsConceded: 0,
          wickets: 0,
          economy: 0,
          wides: 0,
          noBalls: 0,
          dots: 0,
        },
      },
      extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 },
      fallOfWickets: [],
      deliveries: [],
      completedPartnerships: [],
      currentPartnership: {
        batter1Id: s1.id,
        batter1Name: s1.name,
        batter1Runs: 0,
        batter2Id: s2.id,
        batter2Name: s2.name,
        batter2Runs: 0,
        totalRuns: 0,
        balls: 0,
        isCurrent: true,
      },
    };

    const quickMatch: Match = {
      id: matchId,
      title: '5-Over Blitz',
      tournamentName: 'Quick Blitz',
      format: 'CUSTOM',
      totalOvers: 5,
      rules: {
        wideRuns: 1,
        noBallRuns: 1,
        freeHitOnNoBall: true,
        maxOversPerBowler: 2,
        ballsPerOver: 6,
      },
      team1: t1,
      team2: t2,
      playingXI1: t1.players!.map((p) => p.id),
      playingXI2: t2.players!.map((p) => p.id),
      bench1: [],
      bench2: [],
      tossWinnerTeamId: t1.id,
      tossDecision: 'BAT',
      status: 'LIVE',
      currentInningsIndex: 0,
      innings: [initialInn],
      syncStatus: 'LOCAL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await DatabaseService.saveMatch(quickMatch);
    if (onQuickMatchStarted) {
      onQuickMatchStarted(quickMatch);
    } else {
      onOpenMatch(quickMatch.id);
    }
  };

  const handleLoadSample = async () => {
    const sample = createSampleLiveMatch();
    await DatabaseService.saveMatch(sample);
    await DatabaseService.saveTournament(DEMO_TOURNAMENT);
    await loadData();
    showMessage('Demo Loaded', 'Sample match loaded into your Hub.');
  };

  const handleDeleteMatch = (match: Match) => {
    confirmAction(
      'Delete Match',
      `Delete "${match.title}" permanently?`,
      async () => {
        await DatabaseService.deleteMatch(match.id);
        await loadData();
      },
      'Delete'
    );
  };

  const liveMatch = matches.find((m) => m.status === 'LIVE' || m.status === 'INNINGS_BREAK');
  const telemetry = useMemo(() => TelemetryService.getCareerTelemetry(matches), [matches]);

  const filteredMatches = matches.filter((m) => {
    if (filter === 'LIVE' && m.status !== 'LIVE' && m.status !== 'INNINGS_BREAK') return false;
    if (filter === 'COMPLETED' && m.status !== 'COMPLETED' && m.status !== 'TIED') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        m.team1.name.toLowerCase().includes(q) ||
        m.team2.name.toLowerCase().includes(q) ||
        (m.tournamentName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <View style={styles.container}>
      <Header
        title="BOUNDARY"
        subtitle="Telemetry Command Hub"
        syncStatus="LOCAL"
        rightAction={{
          icon: 'color-palette-outline',
          onPress: onOpenSettings,
        }}
      />

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.primary} />
        }
      >
        {/* Command Center Hero Deck */}
        <View style={[styles.heroCard, SHADOWS.card]}>
          <View style={styles.heroHeader}>
            <View>
              <Text style={styles.heroOverline}>DUGOUT COMMAND</Text>
              <Text style={styles.heroTitle}>Match Control Center</Text>
            </View>
            <View style={styles.offlinePill}>
              <Ionicons name="radio" size={12} color={theme.primary} />
              <Text style={styles.offlinePillText}>SQLITE LIVE</Text>
            </View>
          </View>

          <View style={styles.heroActionRow}>
            <TouchableOpacity
              style={[styles.heroPrimaryBtn, SHADOWS.glowLime]}
              onPress={onNewMatch}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle" size={18} color={theme.textInverse} />
              <Text style={styles.heroPrimaryBtnText}>CUSTOM MATCH</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.heroBlitzBtn}
              onPress={handleQuickBlitzMatch}
              activeOpacity={0.85}
            >
              <Ionicons name="flash" size={16} color={theme.secondary} />
              <Text style={styles.heroBlitzText}>5-OV BLITZ</Text>
            </TouchableOpacity>
          </View>

          {liveMatch && (
            <TouchableOpacity
              style={styles.heroResumeBtn}
              onPress={() => onOpenMatch(liveMatch.id)}
              activeOpacity={0.8}
            >
              <View style={styles.liveDot} />
              <Text style={styles.heroResumeText} numberOfLines={1}>
                LIVE NOW: {liveMatch.team1.shortName} vs {liveMatch.team2.shortName} — RESUME
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Global Telemetry Strip + Virtual Coin Toss */}
        <View style={styles.telemetryGridRow}>
          <View style={styles.telemetryKpiGrid}>
            <View style={styles.kpiTile}>
              <Text style={styles.kpiNum}>{telemetry.totalRuns}</Text>
              <Text style={styles.kpiLbl}>RUNS</Text>
            </View>
            <View style={styles.kpiTile}>
              <Text style={[styles.kpiNum, { color: theme.wicketRed }]}>{telemetry.totalWickets}</Text>
              <Text style={styles.kpiLbl}>WKTS</Text>
            </View>
            <View style={styles.kpiTile}>
              <Text style={[styles.kpiNum, { color: theme.gold }]}>{telemetry.totalSixes}</Text>
              <Text style={styles.kpiLbl}>SIXES</Text>
            </View>
            <View style={styles.kpiTile}>
              <Text style={[styles.kpiNum, { color: theme.secondary }]}>{telemetry.totalMatches}</Text>
              <Text style={styles.kpiLbl}>MATCHES</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.tossCard}
            onPress={handleFlipCoin}
            activeOpacity={0.8}
          >
            <Text style={styles.tossEmoji}>{tossResult === 'TAILS' ? '⚡' : '🪙'}</Text>
            <Text style={styles.tossTitle}>
              {tossResult ? `${tossResult}!` : 'FLIP TOSS'}
            </Text>
            <Text style={styles.tossSub}>
              {tossCount > 0 ? `Flip #${tossCount}` : 'Captain Coin'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Saved Custom Squads Strip */}
        {customTeams.length > 0 && (
          <View style={styles.teamsStripSection}>
            <Text style={styles.stripTitle}>SAVED CUSTOM SQUADS ({customTeams.length})</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {customTeams.map((t) => (
                <View key={t.id} style={styles.savedTeamBadge}>
                  <Text style={styles.savedTeamEmoji}>{t.logoEmoji || '🏏'}</Text>
                  <View style={[styles.savedTeamDot, { backgroundColor: t.color }]} />
                  <Text style={styles.savedTeamName}>{t.name}</Text>
                  <Text style={styles.savedTeamRosterCount}>
                    {t.players?.length || 11}p
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Search & Filter */}
        <View style={styles.searchBarRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={theme.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search recent matches..."
              placeholderTextColor={theme.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={theme.textTertiary} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.filterPillGroup}>
            {(['ALL', 'LIVE', 'COMPLETED'] as const).map((tab) => {
              const isSelected = filter === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  style={[styles.filterPill, isSelected && styles.filterPillActive]}
                  onPress={() => setFilter(tab)}
                >
                  <Text style={[styles.filterPillText, isSelected && styles.filterPillTextActive]}>
                    {tab === 'COMPLETED' ? 'DONE' : tab}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>RECENT ACTION</Text>
          <Text style={styles.sectionCount}>{filteredMatches.length} matches</Text>
        </View>

        {filteredMatches.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🏏</Text>
            <Text style={styles.emptyTitle}>Pitch Ready — No Matches Yet</Text>
            <Text style={styles.emptySubtitle}>
              Launch a 1-tap 5-Over Blitz or build full custom XI squads above.
            </Text>
            <TouchableOpacity style={styles.loadDemoLink} onPress={handleLoadSample}>
              <Text style={styles.loadDemoLinkText}>⚡ Or load sample demo match</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredMatches.slice(0, 6).map((m) => (
            <MatchCard
              key={m.id}
              match={m}
              onPress={() => onOpenMatch(m.id)}
              onDelete={() => handleDeleteMatch(m)}
            />
          ))
        )}

        <View style={{ height: 96 }} />
      </ScrollView>
    </View>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    content: { flex: 1, paddingHorizontal: SPACING.md },
    heroCard: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.xl,
      padding: SPACING.lg,
      marginTop: SPACING.md,
      borderWidth: 1,
      borderColor: COLORS.cardBorderAccent,
    },
    heroHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: SPACING.md,
    },
    heroOverline: {
      fontSize: 10,
      fontWeight: '900',
      color: COLORS.primary,
      letterSpacing: 1.4,
    },
    heroTitle: {
      fontSize: 19,
      fontWeight: '900',
      color: COLORS.textPrimary,
      marginTop: 2,
    },
    offlinePill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.surface,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: RADIUS.full,
      gap: 4,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    offlinePillText: { fontSize: 9, fontWeight: '900', color: COLORS.textSecondary },
    heroActionRow: { flexDirection: 'row', gap: 10 },
    heroPrimaryBtn: {
      flex: 1.4,
      flexDirection: 'row',
      backgroundColor: COLORS.primary,
      height: 46,
      borderRadius: RADIUS.md,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    heroPrimaryBtnText: {
      fontSize: 12,
      fontWeight: '900',
      color: COLORS.textInverse,
      letterSpacing: 0.6,
    },
    heroBlitzBtn: {
      flex: 1,
      flexDirection: 'row',
      backgroundColor: COLORS.surface,
      height: 46,
      borderRadius: RADIUS.md,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      borderWidth: 1,
      borderColor: COLORS.secondary,
    },
    heroBlitzText: {
      fontSize: 12,
      fontWeight: '900',
      color: COLORS.secondary,
    },
    heroResumeBtn: {
      marginTop: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.wicketRedMuted,
      height: 40,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderColor: COLORS.wicketRed,
      gap: 8,
      paddingHorizontal: 10,
    },
    liveDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: COLORS.wicketRed,
    },
    heroResumeText: {
      fontSize: 11,
      fontWeight: '900',
      color: COLORS.textPrimary,
    },
    telemetryGridRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: SPACING.md,
    },
    telemetryKpiGrid: {
      flex: 2.3,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    kpiTile: {
      width: '47%',
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.md,
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    kpiNum: {
      fontSize: 17,
      fontWeight: '900',
      color: COLORS.primary,
      fontVariant: ['tabular-nums'],
    },
    kpiLbl: {
      fontSize: 9,
      fontWeight: '800',
      color: COLORS.textTertiary,
      letterSpacing: 0.8,
      marginTop: 1,
    },
    tossCard: {
      flex: 1,
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.md,
      padding: SPACING.sm,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: COLORS.primary,
    },
    tossEmoji: { fontSize: 28, marginBottom: 4 },
    tossTitle: { fontSize: 12, fontWeight: '900', color: COLORS.primary },
    tossSub: { fontSize: 10, color: COLORS.textTertiary, marginTop: 2 },
    teamsStripSection: { marginTop: SPACING.md },
    stripTitle: {
      fontSize: 10,
      fontWeight: '900',
      color: COLORS.textTertiary,
      letterSpacing: 1,
      marginBottom: 8,
    },
    savedTeamBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.card,
      paddingHorizontal: SPACING.md,
      paddingVertical: 8,
      borderRadius: RADIUS.full,
      marginRight: 8,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      gap: 6,
    },
    savedTeamEmoji: { fontSize: 14 },
    savedTeamDot: { width: 8, height: 8, borderRadius: 4 },
    savedTeamName: { fontSize: 12, fontWeight: '800', color: COLORS.textPrimary },
    savedTeamRosterCount: { fontSize: 10, color: COLORS.textTertiary, fontWeight: '700' },
    searchBarRow: { marginTop: SPACING.md, gap: SPACING.sm },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      height: 42,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      gap: 8,
    },
    searchInput: { flex: 1, color: COLORS.textPrimary, fontSize: 13 },
    filterPillGroup: { flexDirection: 'row', gap: 8 },
    filterPill: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: RADIUS.md,
      backgroundColor: COLORS.surface,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    filterPillText: { fontSize: 11, fontWeight: '800', color: COLORS.textSecondary },
    filterPillTextActive: { color: COLORS.textInverse, fontWeight: '900' },
    sectionHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: SPACING.lg,
      marginBottom: SPACING.sm,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '900',
      color: COLORS.textTertiary,
      letterSpacing: 1.2,
    },
    sectionCount: { fontSize: 11, fontWeight: '700', color: COLORS.textTertiary },
    emptyCard: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.xl,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    emptyEmoji: { fontSize: 38, marginBottom: SPACING.sm },
    emptyTitle: { fontSize: 16, fontWeight: '900', color: COLORS.textPrimary },
    emptySubtitle: {
      fontSize: 12,
      color: COLORS.textSecondary,
      textAlign: 'center',
      marginTop: 4,
      lineHeight: 18,
    },
    loadDemoLink: {
      marginTop: SPACING.md,
      paddingVertical: 8,
      paddingHorizontal: SPACING.md,
      backgroundColor: COLORS.primaryMuted,
      borderRadius: RADIUS.full,
      borderWidth: 1,
      borderColor: COLORS.cardBorderAccent,
    },
    loadDemoLinkText: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  });
