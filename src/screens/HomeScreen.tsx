import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  RefreshControl,
} from 'react-native';
import { ThemeColors, SPACING, RADIUS, SHADOWS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Header } from '../components/Header';
import { MatchCard } from '../components/MatchCard';
import { Match, Team } from '../types';
import { DatabaseService } from '../database/database';
import { createSampleLiveMatch, DEMO_TOURNAMENT } from '../services/demoData';
import { confirmAction, showMessage } from '../utils/alerts';
import { Ionicons } from '@expo/vector-icons';

interface HomeScreenProps {
  refreshTrigger?: number;
  onNewMatch: () => void;
  onOpenMatch: (matchId: string) => void;
  onOpenTournament: (tournamentId: string) => void;
  onOpenSettings: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  refreshTrigger = 0,
  onNewMatch,
  onOpenMatch,
  onOpenTournament,
  onOpenSettings,
}) => {
  const { colors: theme } = useTheme();
  const styles = React.useMemo(() => createStyles(theme), [theme]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [customTeams, setCustomTeams] = useState<Team[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'LIVE' | 'COMPLETED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const loadedMatches = await DatabaseService.getAllMatches();
    const loadedTeams = await DatabaseService.getCustomTeams();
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

  const handleLoadSample = async () => {
    const sample = createSampleLiveMatch();
    await DatabaseService.saveMatch(sample);
    await DatabaseService.saveTournament(DEMO_TOURNAMENT);
    await loadData();
    showMessage('Demo Loaded', 'Sample match loaded for demonstration.');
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

  // Find active live match to continue
  const liveMatch = matches.find((m) => m.status === 'LIVE' || m.status === 'INNINGS_BREAK');

  // Filtered matches
  const filteredMatches = matches.filter((m) => {
    if (filter === 'LIVE' && m.status !== 'LIVE' && m.status !== 'INNINGS_BREAK') return false;
    if (filter === 'COMPLETED' && m.status !== 'COMPLETED' && m.status !== 'TIED') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = m.title.toLowerCase();
      const t1 = m.team1.name.toLowerCase();
      const t2 = m.team2.name.toLowerCase();
      const tour = (m.tournamentName || '').toLowerCase();
      return matchTitle.includes(q) || t1.includes(q) || t2.includes(q) || tour.includes(q);
    }
    return true;
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Header
        title="BOUNDARY"
        subtitle="Custom Cricket Scorecard"
        syncStatus="LOCAL"
        rightAction={{
          icon: 'settings-outline',
          onPress: onOpenSettings,
        }}
      />

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.primary}
          />
        }
      >
        {/* Broadcast Hero Action Card */}
        <View
          style={[
            styles.heroCard,
            SHADOWS.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.heroHeader}>
            <View>
              <Text style={[styles.heroBrandText, { color: theme.primary }]}>
                BOUNDARY 🏏
              </Text>
              <Text style={[styles.heroTagline, { color: theme.textSecondary }]}>
                Professional Custom Cricket Scorer
              </Text>
            </View>
            <View
              style={[
                styles.offlinePill,
                { backgroundColor: theme.surface, borderColor: theme.cardBorder },
              ]}
            >
              <Ionicons name="shield-checkmark" size={12} color={theme.primary} />
              <Text style={[styles.offlinePillText, { color: theme.textSecondary }]}>
                Offline Ready
              </Text>
            </View>
          </View>

          <View style={styles.heroBtnGroup}>
            <TouchableOpacity
              style={[
                styles.heroPrimaryBtn,
                { backgroundColor: theme.primary },
              ]}
              onPress={onNewMatch}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle" size={20} color={theme.textInverse} />
              <Text style={[styles.heroPrimaryBtnText, { color: theme.textInverse }]}>
                START NEW CUSTOM MATCH
              </Text>
            </TouchableOpacity>

            {liveMatch && (
              <TouchableOpacity
                style={styles.heroResumeBtn}
                onPress={() => onOpenMatch(liveMatch.id)}
                activeOpacity={0.8}
              >
                <View style={styles.pulseLiveDot} />
                <Text style={styles.heroResumeBtnText} numberOfLines={1}>
                  RESUME: {liveMatch.title}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Custom Teams Shelf if user has created any */}
        {customTeams.length > 0 && (
          <View style={styles.shelfSection}>
            <View style={styles.shelfHeaderRow}>
              <Text style={styles.shelfTitle}>SAVED CUSTOM TEAMS</Text>
              <Text style={styles.shelfCount}>{customTeams.length} teams</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.teamsScroll}>
              {customTeams.map((team) => (
                <View key={team.id} style={styles.customTeamCard}>
                  <Text style={{ fontSize: 24 }}>{team.logoEmoji || '🏏'}</Text>
                  <Text style={styles.customTeamName} numberOfLines={1}>{team.name}</Text>
                  <View style={[styles.teamDot, { backgroundColor: team.color, marginTop: 4 }]} />
                  <Text style={styles.customTeamPlayers}>
                    {team.players ? `${team.players.length} players` : 'Custom Squad'}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Search & Filter Bar */}
        <View style={styles.searchBarRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={theme.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search matches or teams..."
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
                    {tab}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Match List Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>MATCHES</Text>
          <Text style={styles.sectionCount}>{filteredMatches.length} recorded</Text>
        </View>

        {filteredMatches.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🏏</Text>
            <Text style={styles.emptyTitle}>No Matches Created Yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap the green button above to build your custom teams and start scoring ball-by-ball!
            </Text>
            <TouchableOpacity style={styles.loadDemoLink} onPress={handleLoadSample}>
              <Text style={styles.loadDemoLinkText}>⚡ Or load sample demo match</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredMatches.map((m) => (
            <MatchCard
              key={m.id}
              match={m}
              onPress={() => onOpenMatch(m.id)}
              onDelete={() => handleDeleteMatch(m)}
            />
          ))
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  heroCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  heroBrandText: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  heroTagline: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '600',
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
  offlinePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  heroBtnGroup: {
    gap: 10,
  },
  heroPrimaryBtn: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    height: 50,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heroPrimaryBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.textInverse,
    letterSpacing: 0.8,
  },
  heroResumeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.wicketRed,
    gap: 8,
    paddingHorizontal: SPACING.md,
  },
  pulseLiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.wicketRed,
  },
  heroResumeBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  shelfSection: {
    marginTop: SPACING.lg,
  },
  shelfHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  shelfTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textTertiary,
    letterSpacing: 1,
  },
  shelfCount: {
    fontSize: 11,
    color: COLORS.textTertiary,
  },
  teamsScroll: {
    flexDirection: 'row',
  },
  customTeamCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    marginRight: 10,
    minWidth: 100,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  customTeamName: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  customTeamPlayers: {
    fontSize: 10,
    color: COLORS.textTertiary,
    marginTop: 4,
  },
  teamDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  searchBarRow: {
    marginTop: SPACING.lg,
    gap: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    padding: 0,
  },
  filterPillGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  filterPillTextActive: {
    color: COLORS.textInverse,
    fontWeight: '900',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textTertiary,
    letterSpacing: 1,
  },
  sectionCount: {
    fontSize: 11,
    color: COLORS.textTertiary,
  },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginTop: SPACING.sm,
  },
  emptyEmoji: {
    fontSize: 44,
    marginBottom: SPACING.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  loadDemoLink: {
    marginTop: SPACING.md,
    padding: 8,
  },
  loadDemoLinkText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  matchCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  matchCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  matchMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  formatBadge: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.primary,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  matchTitleText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    gap: 4,
  },
  statusBadgeLive: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
  },
  statusBadgeDone: {
    backgroundColor: COLORS.surface,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '900',
  },
  statusTextLive: {
    color: COLORS.wicketRed,
  },
  statusTextDone: {
    color: COLORS.textTertiary,
  },
  teamScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  teamInfoCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  teamEmojiSmall: {
    fontSize: 14,
  },
  teamColorIndicator: {
    width: 6,
    height: 12,
    borderRadius: 3,
  },
  teamNameLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  scoreNumberText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  oversSubText: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  yetToBatText: {
    fontSize: 12,
    color: COLORS.textTertiary,
    fontStyle: 'italic',
  },
  matchCardFooter: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
  },
  liveNoticeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.fourYellow,
  },
  resultSummaryText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});
