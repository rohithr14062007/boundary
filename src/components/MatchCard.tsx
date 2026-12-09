import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, SPACING, RADIUS, SHADOWS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Match } from '../types';
import { CricketScoringEngine } from '../scoring/scoringEngine';

interface MatchCardProps {
  match: Match;
  onPress: () => void;
  onDelete?: () => void;
}

export const MatchCard: React.FC<MatchCardProps> = ({ match: m, onPress, onDelete }) => {
  const { colors: theme } = useTheme();
  const styles = React.useMemo(() => createStyles(theme), [theme]);

  const bpo = m.rules?.ballsPerOver || 6;
  const inn1 = m.innings[0];
  const inn2 = m.innings[1];
  const team1Innings = m.innings.filter((i) => i.battingTeamId === m.team1.id);
  const team2Innings = m.innings.filter((i) => i.battingTeamId === m.team2.id);
  const isLive = m.status === 'LIVE' || m.status === 'INNINGS_BREAK';
  const isDraft = m.status === 'UPCOMING';

  const renderTeamScore = (teamInns: typeof team1Innings) => {
    if (teamInns.length === 0) {
      return <Text style={styles.yetToBatText}>Yet to bat</Text>;
    }
    const latest = teamInns[teamInns.length - 1];
    if (m.format === 'TEST' && teamInns.length > 1) {
      const summary = teamInns
        .map((i) => `${i.totalRuns}/${i.totalWickets}`)
        .join(' & ');
      return (
        <Text style={styles.scoreNumberText}>
          {summary}{' '}
          <Text style={styles.oversSubText}>
            ({CricketScoringEngine.formatOvers(latest.legalBalls, bpo)} ov)
          </Text>
        </Text>
      );
    }
    return (
      <Text style={styles.scoreNumberText}>
        {latest.totalRuns}/{latest.totalWickets}{' '}
        <Text style={styles.oversSubText}>
          ({CricketScoringEngine.formatOvers(latest.legalBalls, bpo)} ov)
        </Text>
      </Text>
    );
  };

  let footerText = '';
  if (isDraft) {
    footerText = '📝 Saved draft — tap to resume scoring';
  } else if (isLive) {
    if (inn2 && inn2.targetRuns !== undefined) {
      const rem = Math.max(0, inn2.targetRuns - inn2.totalRuns);
      const ballsRem = Math.max(0, m.totalOvers * bpo - inn2.legalBalls);
      footerText = `Target: ${inn2.targetRuns} • Need ${rem} runs${m.format !== 'TEST' ? ` off ${ballsRem}b` : ''}`;
    } else if (inn1) {
      const batFirstName = inn1.battingTeamId === m.team1.id ? m.team1.name : m.team2.name;
      footerText = `${batFirstName} batting (${CricketScoringEngine.formatOvers(
        m.innings[m.currentInningsIndex]?.legalBalls || 0,
        bpo
      )} ov)`;
    }
  } else if (m.winType === 'DRAW') {
    footerText = '🤝 Match Drawn';
  } else {
    const winName =
      m.winnerTeamId === m.team1.id
        ? `${m.team1.name} won`
        : m.winnerTeamId === m.team2.id
        ? `${m.team2.name} won`
        : 'Match Tied';
    const detail =
      m.winType === 'INNINGS_AND_RUNS' && m.winMargin !== undefined
        ? ` by an innings & ${m.winMargin} runs`
        : m.winType === 'SUPER_OVER'
        ? ' (Super Over)'
        : m.winMargin !== undefined
        ? ` by ${m.winMargin} ${m.winType?.toLowerCase()}`
        : '';
    footerText = `🏆 ${winName}${detail}`;
  }

  return (
    <TouchableOpacity style={[styles.matchCard, SHADOWS.card]} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.matchCardHeader}>
        <View style={styles.matchMetaLeft}>
          <Text style={styles.formatBadge}>{m.format === '100BALL' ? '100B' : m.format}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.matchTitleText} numberOfLines={1}>
              {m.title}
            </Text>
            {Boolean(m.tournamentName) && (
              <Text style={styles.tourSubText} numberOfLines={1}>
                {m.tournamentName}
              </Text>
            )}
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={[
              styles.statusBadge,
              isLive
                ? { backgroundColor: theme.wicketRedMuted }
                : { backgroundColor: theme.surface },
            ]}
          >
            {isLive && <View style={[styles.pulseLiveDot, { backgroundColor: theme.wicketRed }]} />}
            <Text
              style={[
                styles.statusBadgeText,
                {
                  color: isLive
                    ? theme.wicketRed
                    : isDraft
                    ? theme.primary
                    : theme.textTertiary,
                },
              ]}
            >
              {isDraft ? 'DRAFT' : m.status === 'INNINGS_BREAK' ? 'BREAK' : m.status}
            </Text>
          </View>

          {onDelete && (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation?.();
                onDelete();
              }}
              style={{ padding: 4 }}
            >
              <Ionicons name="trash-outline" size={16} color={theme.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.teamScoreRow}>
        <View style={styles.teamInfoCol}>
          <Text style={styles.teamEmojiSmall}>{m.team1.logoEmoji || '🏏'}</Text>
          <View style={[styles.teamColorIndicator, { backgroundColor: m.team1.color }]} />
          <Text style={styles.teamNameLabel} numberOfLines={1}>
            {m.team1.name}
          </Text>
        </View>
        {renderTeamScore(team1Innings)}
      </View>

      <View style={styles.teamScoreRow}>
        <View style={styles.teamInfoCol}>
          <Text style={styles.teamEmojiSmall}>{m.team2.logoEmoji || '🏏'}</Text>
          <View style={[styles.teamColorIndicator, { backgroundColor: m.team2.color }]} />
          <Text style={styles.teamNameLabel} numberOfLines={1}>
            {m.team2.name}
          </Text>
        </View>
        {renderTeamScore(team2Innings)}
      </View>

      <View style={styles.matchCardFooter}>
        <Text
          style={[
            isLive || isDraft ? styles.liveNoticeText : styles.resultSummaryText,
            isDraft && { color: theme.primary },
          ]}
        >
          {footerText}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    matchCard: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      marginBottom: SPACING.md,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    matchCardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: SPACING.sm,
      paddingBottom: SPACING.xs,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
    },
    matchMetaLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
      marginRight: 8,
    },
    formatBadge: {
      fontSize: 10,
      fontWeight: '900',
      color: COLORS.primary,
      backgroundColor: COLORS.surface,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: RADIUS.sm,
      overflow: 'hidden',
    },
    matchTitleText: {
      fontSize: 13,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    tourSubText: {
      fontSize: 10,
      fontWeight: '600',
      color: COLORS.textTertiary,
    },
    statusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: RADIUS.full,
      gap: 5,
    },
    pulseLiveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    statusBadgeText: {
      fontSize: 10,
      fontWeight: '900',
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
      gap: 8,
      flex: 1,
      marginRight: 8,
    },
    teamEmojiSmall: {
      fontSize: 15,
    },
    teamColorIndicator: {
      width: 4,
      height: 16,
      borderRadius: 2,
    },
    teamNameLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: COLORS.textPrimary,
      flex: 1,
    },
    scoreNumberText: {
      fontSize: 15,
      fontWeight: '900',
      color: COLORS.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    oversSubText: {
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.textTertiary,
    },
    yetToBatText: {
      fontSize: 12,
      fontStyle: 'italic',
      color: COLORS.textTertiary,
    },
    matchCardFooter: {
      marginTop: SPACING.sm,
      paddingTop: SPACING.xs,
      borderTopWidth: 1,
      borderTopColor: COLORS.cardBorder,
    },
    liveNoticeText: {
      fontSize: 11,
      fontWeight: '800',
      color: COLORS.secondary,
    },
    resultSummaryText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primary,
    },
  });
