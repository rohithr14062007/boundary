import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { ThemeColors, SPACING, RADIUS, SHADOWS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Header } from '../components/Header';
import { Tournament, Match, PointsTableRow, Team } from '../types';
import { DatabaseService } from '../database/database';
import { DEMO_TOURNAMENT } from '../services/demoData';
import { StatsService } from '../services/statsService';

interface TournamentsScreenProps {
  onOpenMatch: (matchId: string) => void;
}

export const TournamentsScreen: React.FC<TournamentsScreenProps> = ({
  onOpenMatch,
}) => {
  const { colors: theme } = useTheme();
  const styles = React.useMemo(() => createStyles(theme), [theme]);
  const [tournaments, setTournaments] = useState<Tournament[]>([DEMO_TOURNAMENT]);
  const [selectedTournament, setSelectedTournament] = useState<Tournament>(DEMO_TOURNAMENT);
  const [activeTab, setActiveTab] = useState<'TABLE' | 'STATS' | 'MATCHES'>('TABLE');
  const [matches, setMatches] = useState<Match[]>([]);
  const [pointsTable, setPointsTable] = useState<PointsTableRow[]>([]);

  // Create Tournament Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTourName, setNewTourName] = useState('');
  const [newTourSeason, setNewTourSeason] = useState('2026');

  const loadData = async () => {
    const loadedMatches = await DatabaseService.getAllMatches();
    const loadedTours = await DatabaseService.getAllTournaments();

    setMatches(loadedMatches);
    if (loadedTours.length > 0) {
      setTournaments(loadedTours);
      setSelectedTournament(loadedTours[0]);
    } else {
      const defaultCustomTour: Tournament = {
        id: 'tour_custom',
        name: 'Custom Premier League',
        season: '2026',
        format: 'T20',
        status: 'ONGOING',
        teamIds: [],
        matchesCount: loadedMatches.length,
        syncStatus: 'LOCAL',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setTournaments([defaultCustomTour]);
      setSelectedTournament(defaultCustomTour);
    }

    // Collect all teams from user matches and custom teams
    const teamMap = new Map<string, Team>();
    loadedMatches.forEach((m) => {
      if (m.team1?.id) teamMap.set(m.team1.id, m.team1);
      if (m.team2?.id) teamMap.set(m.team2.id, m.team2);
    });
    const loadedCustomTeams = await DatabaseService.getCustomTeams();
    loadedCustomTeams.forEach((t) => {
      if (!teamMap.has(t.id)) teamMap.set(t.id, t);
    });

    const allTeams = Array.from(teamMap.values());
    const table = StatsService.calculatePointsTable(allTeams, loadedMatches);
    setPointsTable(table);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateTournament = async () => {
    if (!newTourName.trim()) return;

    const newTour: Tournament = {
      id: `tour_${Date.now()}`,
      name: newTourName.trim(),
      season: newTourSeason.trim(),
      format: 'T20',
      status: 'ONGOING',
      teamIds: [],
      matchesCount: 0,
      syncStatus: 'LOCAL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await DatabaseService.saveTournament(newTour);
    setTournaments((prev) => [newTour, ...prev]);
    setSelectedTournament(newTour);
    setShowCreateModal(false);
    setNewTourName('');
  };

  // Top run scorers & wicket takers
  const topScorers = StatsService.getTopRunScorers(matches);
  const topBowlers = StatsService.getTopWicketTakers(matches);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Header
        title="TOURNAMENTS & STATS"
        subtitle={selectedTournament.name}
        rightAction={{
          icon: 'add-circle-outline',
          onPress: () => setShowCreateModal(true),
        }}
      />

      {/* Tournament Selector Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[
          styles.tourSelectorScroll,
          { backgroundColor: theme.surface, borderBottomColor: theme.cardBorder },
        ]}
      >
        {tournaments.map((t) => {
          const isSelected = selectedTournament.id === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[
                styles.tourPill,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
                isSelected && { backgroundColor: theme.primary, borderColor: theme.primary },
              ]}
              onPress={() => setSelectedTournament(t)}
            >
              <Text
                style={[
                  styles.tourPillText,
                  { color: isSelected ? theme.textInverse : theme.textSecondary },
                ]}
              >
                {t.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Tabs */}
      <View
        style={[
          styles.tabBar,
          { backgroundColor: theme.card, borderBottomColor: theme.cardBorder },
        ]}
      >
        {(['TABLE', 'STATS', 'MATCHES'] as const).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tabItem,
                isActive && { borderBottomColor: theme.primary },
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabItemText,
                  { color: isActive ? theme.primary : theme.textTertiary },
                ]}
              >
                {tab === 'TABLE' ? 'POINTS TABLE' : tab === 'STATS' ? 'LEADERS' : 'FIXTURES'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* POINTS TABLE TAB */}
        {activeTab === 'TABLE' && (
          <View style={styles.card}>
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 2.2, textAlign: 'left' }]}>TEAM</Text>
              <Text style={styles.th}>P</Text>
              <Text style={styles.th}>W</Text>
              <Text style={styles.th}>L</Text>
              <Text style={styles.th}>T</Text>
              <Text style={[styles.th, styles.ptsHeader]}>PTS</Text>
              <Text style={styles.th}>NRR</Text>
            </View>

            {pointsTable.map((row, index) => (
              <View key={row.teamId} style={styles.tableRow}>
                <View style={[styles.teamCol, { flex: 2.2 }]}>
                  <Text style={styles.rankNum}>{index + 1}</Text>
                  <View style={[styles.teamDot, { backgroundColor: row.color }]} />
                  <Text style={styles.teamName} numberOfLines={1}>
                    {row.shortName}
                  </Text>
                </View>
                <Text style={styles.td}>{row.played}</Text>
                <Text style={styles.td}>{row.won}</Text>
                <Text style={styles.td}>{row.lost}</Text>
                <Text style={styles.td}>{row.tied}</Text>
                <Text style={[styles.td, styles.ptsCell]}>{row.points}</Text>
                <Text style={[styles.td, styles.nrrCell]}>
                  {row.netRunRate > 0 ? `+${row.netRunRate}` : row.netRunRate}
                </Text>
              </View>
            ))}

            <View style={styles.tableLegend}>
              <Text style={styles.legendText}>
                Top 4 teams qualify for Playoffs • Win: 2 pts • Tie: 1 pt
              </Text>
            </View>
          </View>
        )}

        {/* LEADERS TAB (ORANGE CAP & PURPLE CAP) */}
        {activeTab === 'STATS' && (
          <View style={{ gap: SPACING.md }}>
            {/* Orange Cap (Most Runs) */}
            <View style={styles.card}>
              <View style={styles.capHeader}>
                <Text style={styles.capEmoji}>🟠</Text>
                <Text style={styles.orangeCapTitle}>TOP RUN SCORERS (ORANGE CAP)</Text>
              </View>

              {topScorers.slice(0, 5).map((b, idx) => (
                <View key={b.playerId} style={styles.leaderRow}>
                  <Text style={styles.leaderRank}>{idx + 1}</Text>
                  <View style={styles.leaderInfo}>
                    <Text style={styles.leaderName}>{b.name}</Text>
                    <Text style={styles.leaderTeam}>
                      {b.teamName} • {b.matches} matches • SR: {b.strikeRate}
                    </Text>
                  </View>
                  <View style={styles.leaderStatsBox}>
                    <Text style={styles.leaderStatRuns}>{b.runs}</Text>
                    <Text style={styles.leaderStatSub}>
                      {b.fours}x4 • {b.sixes}x6
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Purple Cap (Most Wickets) */}
            <View style={styles.card}>
              <View style={styles.capHeader}>
                <Text style={styles.capEmoji}>🟣</Text>
                <Text style={styles.purpleCapTitle}>TOP WICKET TAKERS (PURPLE CAP)</Text>
              </View>

              {topBowlers.slice(0, 5).map((bw, idx) => (
                <View key={bw.playerId} style={styles.leaderRow}>
                  <Text style={styles.leaderRank}>{idx + 1}</Text>
                  <View style={styles.leaderInfo}>
                    <Text style={styles.leaderName}>{bw.name}</Text>
                    <Text style={styles.leaderTeam}>
                      {bw.teamName} • {bw.overs} overs • Econ: {bw.economy}
                    </Text>
                  </View>
                  <View style={styles.leaderStatsBox}>
                    <Text style={styles.leaderStatWickets}>{bw.wickets}</Text>
                    <Text style={styles.leaderStatSub}>wickets</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* MATCHES / FIXTURES TAB */}
        {activeTab === 'MATCHES' && (
          <View style={{ gap: SPACING.sm }}>
            {matches.map((m) => (
              <TouchableOpacity
                key={m.id}
                style={[styles.matchCard, SHADOWS.card]}
                onPress={() => onOpenMatch(m.id)}
              >
                <View style={styles.matchCardTop}>
                  <Text style={styles.matchFormat}>{m.format}</Text>
                  <Text style={styles.matchStatus}>{m.status}</Text>
                </View>
                <Text style={styles.matchTitle}>{m.title}</Text>
                <Text style={styles.matchTeams}>
                  {m.team1.name} vs {m.team2.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Create Tournament Modal */}
      <Modal visible={showCreateModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>CREATE TOURNAMENT</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Tournament Name</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Summer Premier League"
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

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={styles.modalCancelBtnText}>CANCEL</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalCreateBtn}
                onPress={handleCreateTournament}
              >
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
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tourSelectorScroll: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  tourPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  tourPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tourPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  tourPillTextActive: {
    color: COLORS.textInverse,
  },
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
  tabItemActive: {
    borderBottomColor: COLORS.primary,
  },
  tabItemText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textTertiary,
    letterSpacing: 1,
  },
  tabItemTextActive: {
    color: COLORS.primary,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  th: {
    flex: 1,
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textTertiary,
    textAlign: 'center',
  },
  ptsHeader: {
    color: COLORS.primary,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  teamCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rankNum: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textTertiary,
    width: 14,
  },
  teamDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  teamName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  td: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
  ptsCell: {
    color: COLORS.primary,
    fontWeight: '900',
    fontSize: 14,
  },
  nrrCell: {
    fontSize: 11,
  },
  tableLegend: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  legendText: {
    fontSize: 10,
    color: COLORS.textTertiary,
    textAlign: 'center',
  },
  capHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: 6,
  },
  capEmoji: {
    fontSize: 18,
  },
  orangeCapTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FB923C',
    letterSpacing: 1,
  },
  purpleCapTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#A855F7',
    letterSpacing: 1,
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  leaderRank: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textTertiary,
    width: 24,
  },
  leaderInfo: {
    flex: 1,
  },
  leaderName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  leaderTeam: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 1,
  },
  leaderStatsBox: {
    alignItems: 'flex-end',
  },
  leaderStatRuns: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FB923C',
  },
  leaderStatWickets: {
    fontSize: 16,
    fontWeight: '900',
    color: '#A855F7',
  },
  leaderStatSub: {
    fontSize: 10,
    color: COLORS.textTertiary,
  },
  matchCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  matchCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  matchFormat: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  matchStatus: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  matchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  matchTeams: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
    marginBottom: SPACING.md,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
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
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: SPACING.sm,
  },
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
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  modalCreateBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCreateBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textInverse,
  },
});
