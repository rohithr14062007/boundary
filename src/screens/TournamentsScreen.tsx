import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, SPACING, RADIUS, SHADOWS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Header } from '../components/Header';
import { MatchCard } from '../components/MatchCard';
import { Tournament, Match, MatchFormat, PointsTableRow, Team } from '../types';
import { DatabaseService } from '../database/database';
import { StatsService } from '../services/statsService';
import { TelemetryService } from '../services/telemetryService';
import { confirmAction, showMessage } from '../utils/alerts';

interface TournamentsScreenProps {
  refreshTrigger?: number;
  onOpenMatch: (matchId: string) => void;
}

const ALL_SERIES_OPTION: Tournament = {
  id: '__ALL__',
  name: 'All Matches (Overall)',
  season: 'All Seasons',
  format: 'T20',
  status: 'ONGOING',
  teamIds: [],
  matchesCount: 0,
  syncStatus: 'LOCAL',
  createdAt: '',
  updatedAt: '',
};

export const TournamentsScreen: React.FC<TournamentsScreenProps> = ({
  refreshTrigger = 0,
  onOpenMatch,
}) => {
  const { colors: theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [savedTournaments, setSavedTournaments] = useState<Tournament[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string>('__ALL__');
  const [activeTab, setActiveTab] = useState<'TABLE' | 'STATS' | 'RECORDS' | 'MATCHES'>('TABLE');
  const [matches, setMatches] = useState<Match[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTourName, setNewTourName] = useState('');
  const [newTourSeason, setNewTourSeason] = useState('2026');
  const [newTourFormat, setNewTourFormat] = useState<MatchFormat>('T20');

  const loadData = async () => {
    const [loadedMatches, loadedTours] = await Promise.all([
      DatabaseService.getAllMatches(),
      DatabaseService.getAllTournaments(),
    ]);
    setMatches(loadedMatches);
    setSavedTournaments(loadedTours);
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const tournamentScopes = useMemo<Tournament[]>(() => {
    const byName = new Map<string, Tournament>();
    savedTournaments.forEach((t) => {
      byName.set(t.name.trim().toLowerCase(), t);
    });

    matches.forEach((m) => {
      const tName = (m.tournamentName || '').trim();
      if (!tName) return;
      const key = tName.toLowerCase();
      if (!byName.has(key)) {
        byName.set(key, {
          id: m.tournamentId || `series_${key}`,
          name: tName,
          season: m.createdAt ? new Date(m.createdAt).getFullYear().toString() : '2026',
          format: m.format,
          status: 'ONGOING',
          teamIds: [],
          matchesCount: 0,
          syncStatus: 'LOCAL',
          createdAt: m.createdAt,
          updatedAt: m.updatedAt,
        });
      }
    });

    return [ALL_SERIES_OPTION, ...Array.from(byName.values())];
  }, [savedTournaments, matches]);

  const activeTournament =
    tournamentScopes.find((t) => t.id === selectedTournamentId) || ALL_SERIES_OPTION;

  const scopedMatches = useMemo(() => {
    if (activeTournament.id === '__ALL__') return matches;
    const targetName = activeTournament.name.trim().toLowerCase();
    return matches.filter(
      (m) =>
        m.tournamentId === activeTournament.id ||
        (m.tournamentName || '').trim().toLowerCase() === targetName
    );
  }, [matches, activeTournament]);

  const scopedTeams = useMemo(() => {
    const map = new Map<string, Team>();
    scopedMatches.forEach((m) => {
      if (m.team1?.name) map.set(m.team1.name.trim().toLowerCase(), m.team1);
      if (m.team2?.name) map.set(m.team2.name.trim().toLowerCase(), m.team2);
    });
    return Array.from(map.values());
  }, [scopedMatches]);

  const pointsTable: PointsTableRow[] = useMemo(
    () => StatsService.calculatePointsTable(scopedTeams, scopedMatches),
    [scopedTeams, scopedMatches]
  );

  const topScorers = useMemo(
    () => StatsService.getTopRunScorers(scopedMatches),
    [scopedMatches]
  );

  const topBowlers = useMemo(
    () => StatsService.getTopWicketTakers(scopedMatches),
    [scopedMatches]
  );

  const records = useMemo(
    () => TelemetryService.getSeriesRecords(scopedMatches),
    [scopedMatches]
  );

  const completedCount = scopedMatches.filter(
    (m) => m.status === 'COMPLETED' || m.status === 'TIED'
  ).length;
  const liveCount = scopedMatches.filter(
    (m) => m.status === 'LIVE' || m.status === 'INNINGS_BREAK'
  ).length;

  const isSavedRecord = savedTournaments.some((t) => t.id === activeTournament.id);

  const handleCreateTournament = async () => {
    if (!newTourName.trim()) {
      showMessage('Missing Name', 'Please enter a tournament or series name.');
      return;
    }

    const newTour: Tournament = {
      id: `tour_${Date.now()}`,
      name: newTourName.trim(),
      season: newTourSeason.trim() || '2026',
      format: newTourFormat,
      status: 'ONGOING',
      teamIds: [],
      matchesCount: 0,
      syncStatus: 'LOCAL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await DatabaseService.saveTournament(newTour);
    setSavedTournaments((prev) => [newTour, ...prev]);
    setSelectedTournamentId(newTour.id);
    setShowCreateModal(false);
    setNewTourName('');
  };

  const handleDeleteTournament = () => {
    if (!isSavedRecord) return;
    confirmAction(
      'Remove Tournament',
      `Remove "${activeTournament.name}" from saved tournaments? (Your match scorecards will stay intact.)`,
      async () => {
        await DatabaseService.deleteTournament(activeTournament.id);
        setSavedTournaments((prev) => prev.filter((t) => t.id !== activeTournament.id));
        setSelectedTournamentId('__ALL__');
      },
      'Remove'
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="PULSE"
        subtitle={activeTournament.name}
        rightAction={{
          icon: 'add-circle-outline',
          onPress: () => setShowCreateModal(true),
        }}
      />

      {/* Series Selector Ribbon */}
      <View style={styles.selectorWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tourSelectorContent}
        >
          {tournamentScopes.map((t) => {
            const isSelected = activeTournament.id === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.tourPill, isSelected && styles.tourPillActive]}
                onPress={() => setSelectedTournamentId(t.id)}
              >
                <Text style={[styles.tourPillText, isSelected && styles.tourPillTextActive]}>
                  {t.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 4 Pro Analytics Tabs */}
      <View style={styles.tabBar}>
        {(
          [
            { id: 'TABLE', label: 'STANDINGS' },
            { id: 'STATS', label: 'LEADERS' },
            { id: 'RECORDS', label: 'RECORDS' },
            { id: 'MATCHES', label: 'FIXTURES' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabItem, isActive && styles.tabItemActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={[styles.tabItemText, isActive && styles.tabItemTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.primary} />
        }
      >
        {/* Crisp Overview Card */}
        <View style={[styles.overviewCard, SHADOWS.card]}>
          <View style={styles.overviewHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.overviewTitle} numberOfLines={1}>
                {activeTournament.name}
              </Text>
              <Text style={styles.overviewSub}>
                {activeTournament.season} • {activeTournament.format === '100BALL' ? '100-Ball' : activeTournament.format}
                {liveCount > 0 ? ` • ${liveCount} Live` : ''}
              </Text>
            </View>
            {isSavedRecord && (
              <TouchableOpacity onPress={handleDeleteTournament} style={styles.deleteTourBtn}>
                <Ionicons name="trash-outline" size={16} color={theme.textTertiary} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.overviewStatsRow}>
            <View style={styles.overviewStatBox}>
              <Text style={styles.overviewStatNum}>{scopedMatches.length}</Text>
              <Text style={styles.overviewStatLabel}>MATCHES</Text>
            </View>
            <View style={styles.overviewStatBox}>
              <Text style={styles.overviewStatNum}>{completedCount}</Text>
              <Text style={styles.overviewStatLabel}>COMPLETED</Text>
            </View>
            <View style={styles.overviewStatBox}>
              <Text style={styles.overviewStatNum}>{pointsTable.length}</Text>
              <Text style={styles.overviewStatLabel}>TEAMS</Text>
            </View>
          </View>
        </View>

        {/* STANDINGS */}
        {activeTab === 'TABLE' && (
          <View style={styles.card}>
            {pointsTable.length === 0 ? (
              <View style={styles.emptyBlock}>
                <Text style={styles.emptyIcon}>🏆</Text>
                <Text style={styles.emptyTitle}>No Standings Yet</Text>
                <Text style={styles.emptySub}>
                  {activeTournament.id === '__ALL__'
                    ? 'Create and complete matches to automatically generate team standings and Net Run Rate.'
                    : `No matches found for "${activeTournament.name}". Enter "${activeTournament.name}" in Tournament/Series when creating a match.`}
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, { flex: 2.3, textAlign: 'left' }]}>TEAM</Text>
                  <Text style={styles.th}>P</Text>
                  <Text style={styles.th}>W</Text>
                  <Text style={styles.th}>L</Text>
                  <Text style={styles.th}>T</Text>
                  <Text style={[styles.th, styles.ptsHeader]}>PTS</Text>
                  <Text style={styles.th}>NRR</Text>
                </View>

                {pointsTable.map((row, index) => {
                  const showCut = pointsTable.length >= 4 && index === 3;
                  return (
                    <View
                      key={row.teamId}
                      style={[styles.tableRow, showCut && styles.playoffCutBorder]}
                    >
                      <View style={[styles.teamCol, { flex: 2.3 }]}>
                        <Text style={styles.rankNum}>{index + 1}</Text>
                        <View style={[styles.teamDot, { backgroundColor: row.color }]} />
                        <Text style={styles.teamName} numberOfLines={1}>
                          {row.shortName}
                        </Text>
                      </View>
                      <Text style={styles.td}>{row.played}</Text>
                      <Text style={styles.td}>{row.won}</Text>
                      <Text style={styles.td}>{row.lost}</Text>
                      <Text style={styles.td}>{row.tied + row.noResult}</Text>
                      <Text style={[styles.td, styles.ptsCell]}>{row.points}</Text>
                      <Text style={[styles.td, styles.nrrCell]}>
                        {row.netRunRate > 0 ? `+${row.netRunRate}` : row.netRunRate}
                      </Text>
                    </View>
                  );
                })}

                <View style={styles.tableLegend}>
                  <Text style={styles.legendText}>
                    {pointsTable.length >= 4
                      ? 'Top 4 teams above the line qualify • Win: 2 pts • Tie/Draw: 1 pt • Sorted by Pts, NRR'
                      : 'Win: 2 pts • Tie/Draw: 1 pt • Sorted by Points then Net Run Rate (NRR)'}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}

        {/* LEADERS */}
        {activeTab === 'STATS' && (
          <View style={{ gap: SPACING.md }}>
            <View style={styles.card}>
              <View style={styles.capHeader}>
                <Text style={styles.capEmoji}>🏏</Text>
                <Text style={styles.orangeCapTitle}>TOP RUN SCORERS</Text>
              </View>

              {topScorers.length === 0 ? (
                <Text style={styles.emptyCardNote}>
                  No batting runs recorded in this tournament yet.
                </Text>
              ) : (
                topScorers.slice(0, 5).map((b, idx) => (
                  <View key={`${b.playerId}_${idx}`} style={styles.leaderRow}>
                    <Text style={styles.leaderRank}>{idx + 1}</Text>
                    <View style={styles.leaderInfo}>
                      <Text style={styles.leaderName}>{b.name}</Text>
                      <Text style={styles.leaderTeam}>
                        {b.teamName} • {b.matches} match{b.matches === 1 ? '' : 'es'} • SR {b.strikeRate}
                      </Text>
                    </View>
                    <View style={styles.leaderStatsBox}>
                      <Text style={styles.leaderStatRuns}>{b.runs}</Text>
                      <Text style={styles.leaderStatSub}>
                        {b.balls}b • {b.fours}x4 {b.sixes}x6
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            <View style={styles.card}>
              <View style={styles.capHeader}>
                <Text style={styles.capEmoji}>🎯</Text>
                <Text style={styles.purpleCapTitle}>TOP WICKET TAKERS</Text>
              </View>

              {topBowlers.length === 0 ? (
                <Text style={styles.emptyCardNote}>
                  No bowling spells recorded in this tournament yet.
                </Text>
              ) : (
                topBowlers.slice(0, 5).map((bw, idx) => (
                  <View key={`${bw.playerId}_${idx}`} style={styles.leaderRow}>
                    <Text style={styles.leaderRank}>{idx + 1}</Text>
                    <View style={styles.leaderInfo}>
                      <Text style={styles.leaderName}>{bw.name}</Text>
                      <Text style={styles.leaderTeam}>
                        {bw.teamName} • {bw.overs} ov • Econ {bw.economy}
                      </Text>
                    </View>
                    <View style={styles.leaderStatsBox}>
                      <Text style={styles.leaderStatWickets}>{bw.wickets}</Text>
                      <Text style={styles.leaderStatSub}>
                        {bw.runsConceded} runs • {bw.maidens}m
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {/* RECORDS (HALL OF FAME) */}
        {activeTab === 'RECORDS' && (
          <View style={styles.recordsGrid}>
            <View style={styles.recordCard}>
              <Text style={styles.recordOverline}>🔥 HIGHEST TEAM TOTAL</Text>
              {records.highestTotal ? (
                <>
                  <Text style={styles.recordValue}>{records.highestTotal.score}</Text>
                  <Text style={styles.recordPlayer}>{records.highestTotal.teamName}</Text>
                  <Text style={styles.recordSub}>{records.highestTotal.matchTitle}</Text>
                </>
              ) : (
                <Text style={styles.emptyCardNote}>No innings recorded yet</Text>
              )}
            </View>

            <View style={styles.recordCard}>
              <Text style={styles.recordOverline}>⚡ BEST INDIVIDUAL KNOCK</Text>
              {records.bestKnock ? (
                <>
                  <Text style={styles.recordValue}>
                    {records.bestKnock.runs}{' '}
                    <Text style={{ fontSize: 13 }}>({records.bestKnock.balls}b)</Text>
                  </Text>
                  <Text style={styles.recordPlayer}>
                    {records.bestKnock.playerName} • {records.bestKnock.teamName}
                  </Text>
                </>
              ) : (
                <Text style={styles.emptyCardNote}>No batting stats yet</Text>
              )}
            </View>

            <View style={styles.recordCard}>
              <Text style={styles.recordOverline}>🎯 BEST BOWLING FIGURES</Text>
              {records.bestBowling ? (
                <>
                  <Text style={[styles.recordValue, { color: theme.wicketRed }]}>
                    {records.bestBowling.figures}
                  </Text>
                  <Text style={styles.recordPlayer}>
                    {records.bestBowling.playerName} • {records.bestBowling.teamName}
                  </Text>
                  <Text style={styles.recordSub}>Economy: {records.bestBowling.economy}</Text>
                </>
              ) : (
                <Text style={styles.emptyCardNote}>No bowling spells yet</Text>
              )}
            </View>

            <View style={styles.recordCard}>
              <Text style={styles.recordOverline}>💥 MOST SIXES IN AN INNINGS</Text>
              {records.mostSixesKnock ? (
                <>
                  <Text style={[styles.recordValue, { color: theme.gold }]}>
                    {records.mostSixesKnock.sixes} SIXES
                  </Text>
                  <Text style={styles.recordPlayer}>
                    {records.mostSixesKnock.playerName} • {records.mostSixesKnock.teamName}
                  </Text>
                  <Text style={styles.recordSub}>{records.mostSixesKnock.runs} runs total</Text>
                </>
              ) : (
                <Text style={styles.emptyCardNote}>No sixes hit yet</Text>
              )}
            </View>
          </View>
        )}

        {/* FIXTURES */}
        {activeTab === 'MATCHES' && (
          <View>
            {scopedMatches.length === 0 ? (
              <View style={styles.card}>
                <View style={styles.emptyBlock}>
                  <Text style={styles.emptyIcon}>📅</Text>
                  <Text style={styles.emptyTitle}>No Fixtures in Series</Text>
                  <Text style={styles.emptySub}>
                    Matches created with "{activeTournament.name}" will appear here automatically with full live scores and results.
                  </Text>
                </View>
              </View>
            ) : (
              scopedMatches.map((m) => (
                <MatchCard key={m.id} match={m} onPress={() => onOpenMatch(m.id)} />
              ))
            )}
          </View>
        )}

        <View style={{ height: 96 }} />
      </ScrollView>

      {/* Create Tournament Modal */}
      <Modal
        visible={showCreateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>CREATE TOURNAMENT</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Tournament / Series Name</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Weekend Premier Cup"
                placeholderTextColor={theme.textTertiary}
                value={newTourName}
                onChangeText={setNewTourName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Season / Year</Text>
              <TextInput
                style={styles.modalInput}
                value={newTourSeason}
                onChangeText={setNewTourSeason}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Format</Text>
              <View style={styles.formatGrid}>
                {(['T20', 'ODI', 'TEST', 'T10', '100BALL', 'CUSTOM'] as MatchFormat[]).map(
                  (fmt) => {
                    const active = newTourFormat === fmt;
                    return (
                      <TouchableOpacity
                        key={fmt}
                        style={[styles.formatOptPill, active && styles.formatOptPillActive]}
                        onPress={() => setNewTourFormat(fmt)}
                      >
                        <Text style={[styles.formatOptText, active && styles.formatOptTextActive]}>
                          {fmt === '100BALL' ? '100-BALL' : fmt}
                        </Text>
                      </TouchableOpacity>
                    );
                  }
                )}
              </View>
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={styles.modalCancelBtnText}>CANCEL</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalCreateBtn} onPress={handleCreateTournament}>
                <Text style={styles.modalCreateBtnText}>CREATE</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    selectorWrapper: {
      backgroundColor: COLORS.surface,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
    },
    tourSelectorContent: {
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      alignItems: 'center',
    },
    tourPill: {
      paddingHorizontal: SPACING.md,
      paddingVertical: 7,
      borderRadius: RADIUS.full,
      backgroundColor: COLORS.card,
      marginRight: 8,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    tourPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    tourPillText: { fontSize: 12, fontWeight: '800', color: COLORS.textSecondary },
    tourPillTextActive: { color: COLORS.textInverse },
    tabBar: {
      flexDirection: 'row',
      backgroundColor: COLORS.card,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
    },
    tabItem: {
      flex: 1,
      paddingVertical: SPACING.md,
      alignItems: 'center',
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
    tabItemActive: { borderBottomColor: COLORS.primary },
    tabItemText: { fontSize: 10, fontWeight: '900', color: COLORS.textTertiary, letterSpacing: 0.8 },
    tabItemTextActive: { color: COLORS.primary },
    content: { flex: 1, padding: SPACING.md },
    overviewCard: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      marginBottom: SPACING.md,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    overviewHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm },
    overviewTitle: { fontSize: 15, fontWeight: '900', color: COLORS.textPrimary },
    overviewSub: { fontSize: 11, fontWeight: '700', color: COLORS.textTertiary, marginTop: 2 },
    deleteTourBtn: { padding: 6, borderRadius: RADIUS.sm, backgroundColor: COLORS.surface },
    overviewStatsRow: { flexDirection: 'row', gap: 8 },
    overviewStatBox: {
      flex: 1,
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.md,
      paddingVertical: 8,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    overviewStatNum: { fontSize: 16, fontWeight: '900', color: COLORS.primary },
    overviewStatLabel: {
      fontSize: 9,
      fontWeight: '800',
      color: COLORS.textTertiary,
      marginTop: 2,
      letterSpacing: 0.6,
    },
    card: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    emptyBlock: { alignItems: 'center', paddingVertical: SPACING.lg, paddingHorizontal: SPACING.md },
    emptyIcon: { fontSize: 34, marginBottom: 8 },
    emptyTitle: { fontSize: 15, fontWeight: '900', color: COLORS.textPrimary },
    emptySub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 18 },
    emptyCardNote: {
      fontSize: 12,
      color: COLORS.textTertiary,
      fontStyle: 'italic',
      paddingVertical: SPACING.sm,
    },
    tableHeader: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
      paddingBottom: 8,
      marginBottom: 4,
    },
    th: { flex: 0.8, fontSize: 10, fontWeight: '900', color: COLORS.textTertiary, textAlign: 'center' },
    ptsHeader: { color: COLORS.primary },
    tableRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
    },
    playoffCutBorder: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
    teamCol: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    rankNum: { width: 14, fontSize: 11, fontWeight: '800', color: COLORS.textTertiary },
    teamDot: { width: 8, height: 8, borderRadius: 4 },
    teamName: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary },
    td: { flex: 0.8, fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', fontVariant: ['tabular-nums'] },
    ptsCell: { fontWeight: '900', color: COLORS.primary, fontSize: 13 },
    nrrCell: { fontSize: 11, color: COLORS.textPrimary, fontWeight: '600' },
    tableLegend: { marginTop: SPACING.sm, paddingTop: 6 },
    legendText: { fontSize: 10, color: COLORS.textTertiary, textAlign: 'center' },
    capHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: SPACING.sm,
      paddingBottom: SPACING.xs,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
    },
    capEmoji: { fontSize: 16 },
    orangeCapTitle: { fontSize: 12, fontWeight: '900', color: COLORS.extraOrange, letterSpacing: 1 },
    purpleCapTitle: { fontSize: 12, fontWeight: '900', color: COLORS.purple, letterSpacing: 1 },
    leaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
    },
    leaderRank: { width: 24, fontSize: 13, fontWeight: '900', color: COLORS.textTertiary },
    leaderInfo: { flex: 1 },
    leaderName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
    leaderTeam: { fontSize: 11, color: COLORS.textTertiary, marginTop: 2 },
    leaderStatsBox: { alignItems: 'flex-end' },
    leaderStatRuns: { fontSize: 16, fontWeight: '900', color: COLORS.extraOrange },
    leaderStatWickets: { fontSize: 16, fontWeight: '900', color: COLORS.purple },
    leaderStatSub: { fontSize: 10, color: COLORS.textTertiary },
    recordsGrid: { gap: SPACING.sm },
    recordCard: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    recordOverline: { fontSize: 10, fontWeight: '900', color: COLORS.textTertiary, letterSpacing: 1 },
    recordValue: { fontSize: 22, fontWeight: '900', color: COLORS.primary, marginTop: 4 },
    recordPlayer: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 },
    recordSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg },
    modalContent: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.xl,
      padding: SPACING.xl,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.primary, marginBottom: SPACING.md, letterSpacing: 1 },
    inputGroup: { marginBottom: SPACING.md },
    inputLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 6 },
    modalInput: {
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      paddingHorizontal: SPACING.md,
      height: 48,
      color: COLORS.textPrimary,
      fontSize: 14,
    },
    formatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    formatOptPill: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: RADIUS.md,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    formatOptPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    formatOptText: { fontSize: 11, fontWeight: '800', color: COLORS.textSecondary },
    formatOptTextActive: { color: COLORS.textInverse, fontWeight: '900' },
    modalBtnRow: { flexDirection: 'row', gap: 12, marginTop: SPACING.md },
    modalCancelBtn: {
      flex: 1,
      backgroundColor: COLORS.surface,
      height: 48,
      borderRadius: RADIUS.md,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    modalCancelBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.textSecondary },
    modalCreateBtn: {
      flex: 1,
      backgroundColor: COLORS.primary,
      height: 48,
      borderRadius: RADIUS.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalCreateBtnText: { fontSize: 14, fontWeight: '900', color: COLORS.textInverse },
  });
