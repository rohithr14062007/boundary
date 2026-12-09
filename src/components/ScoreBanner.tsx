import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SPACING, RADIUS, SHADOWS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Match, InningsState, Delivery } from '../types';
import { CricketScoringEngine } from '../scoring/scoringEngine';

interface ScoreBannerProps {
  match: Match;
  innings: InningsState;
  onPressChangeBowler?: () => void;
}

export const ScoreBanner: React.FC<ScoreBannerProps> = ({
  match,
  innings,
  onPressChangeBowler,
}) => {
  const { colors: COLORS } = useTheme();

  const batTeam = innings.battingTeamId === match.team1.id ? match.team1 : match.team2;
  const oversStr = CricketScoringEngine.formatOvers(innings.legalBalls);
  const crr = CricketScoringEngine.calculateCRR(innings.totalRuns, innings.legalBalls);

  const striker = innings.batters[innings.currentStrikerId] || {
    name: 'Striker',
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    strikeRate: 0,
  };

  const nonStriker = innings.batters[innings.currentNonStrikerId] || {
    name: 'Non-Striker',
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    strikeRate: 0,
  };

  const bowler = innings.bowlers[innings.currentBowlerId] || {
    name: 'Bowler',
    overs: 0,
    maidens: 0,
    runsConceded: 0,
    wickets: 0,
    economy: 0,
  };

  // Target calculation if chasing
  let targetInfo: { required: number; remainingBalls: number; rrr: number } | null = null;
  if (innings.targetRuns !== undefined) {
    const required = Math.max(0, innings.targetRuns - innings.totalRuns);
    const totalMatchBalls = innings.totalOvers * 6;
    const remainingBalls = Math.max(0, totalMatchBalls - innings.legalBalls);
    const rrr = CricketScoringEngine.calculateRRR(
      innings.targetRuns,
      innings.totalRuns,
      remainingBalls
    );
    targetInfo = { required, remainingBalls, rrr };
  }

  // Deliveries of ONLY the current over
  const currentOverIndex =
    innings.isCompleted && innings.legalBalls > 0 && innings.legalBalls % 6 === 0
      ? Math.floor((innings.legalBalls - 1) / 6)
      : Math.floor(innings.legalBalls / 6);

  const currentOverDeliveries = innings.deliveries.filter(
    (d) => d.overNumber === currentOverIndex
  );
  const legalBallsInCurrentOver = currentOverDeliveries.filter(
    (d) => d.isLegalDelivery
  ).length;
  const remainingSlotsInOver = Math.max(0, 6 - legalBallsInCurrentOver);

  // T20I Powerplay (Overs 1-6)
  const isT20Powerplay =
    match.format === 'T20' &&
    innings.totalOvers === 20 &&
    currentOverIndex < 6 &&
    !innings.isCompleted;

  const isSuperOver = innings.totalOvers === 1 && innings.inningsNumber >= 3;

  const partnershipRuns = innings.currentPartnership?.totalRuns ?? 0;
  const partnershipBalls = innings.currentPartnership?.balls ?? 0;

  const renderBallBubble = (del: Delivery, idx: number) => {
    let bg = COLORS.surface;
    let textColor = COLORS.textPrimary;
    let label = `${del.runsBatter}`;

    if (del.isWicket) {
      bg = COLORS.wicketRed;
      textColor = '#FFFFFF';
      label = 'W';
    } else if (del.runsBatter === 6) {
      bg = COLORS.primary;
      textColor = COLORS.textInverse;
      label = '6';
    } else if (del.runsBatter === 4) {
      bg = COLORS.fourYellow;
      textColor = '#0B0F17';
      label = '4';
    } else if (del.extraType === 'WIDE') {
      bg = COLORS.extraOrange;
      textColor = '#0B0F17';
      label = del.runsExtras > 1 ? `${del.runsExtras}Wd` : 'Wd';
    } else if (del.extraType === 'NO_BALL') {
      bg = COLORS.extraOrange;
      textColor = '#0B0F17';
      label = del.runsBatter > 0 ? `${del.runsBatter}+Nb` : 'Nb';
    } else if (del.extraType === 'BYE') {
      label = `${del.runsExtras}B`;
    } else if (del.extraType === 'LEG_BYE') {
      label = `${del.runsExtras}Lb`;
    } else if (del.extraType === 'PENALTY') {
      bg = COLORS.secondary;
      textColor = '#0B0F17';
      label = `${del.runsExtras}P`;
    } else if (del.runsBatter === 0) {
      label = '•';
    }

    return (
      <View key={del.id || idx} style={[styles.ballBubble, { backgroundColor: bg }]}>
        <Text style={[styles.ballBubbleText, { color: textColor }]}>{label}</Text>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.broadcastCard,
        SHADOWS.card,
        { backgroundColor: COLORS.card, borderColor: COLORS.cardBorder },
      ]}
    >
      {/* Top Ribbon */}
      <View style={styles.topRibbon}>
        <View style={styles.teamBadgeRow}>
          <Text style={styles.teamEmoji}>{batTeam.logoEmoji || '🏏'}</Text>
          <View style={[styles.colorIndicator, { backgroundColor: batTeam.color }]} />
          <Text style={[styles.teamNameTitle, { color: COLORS.textPrimary }]} numberOfLines={1}>
            {batTeam.name}
          </Text>
          <View
            style={[
              styles.inningsPill,
              { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
            ]}
          >
            <Text style={[styles.inningsPillText, { color: COLORS.textSecondary }]}>
              {isSuperOver ? 'SUPER OVER' : `INN ${innings.inningsNumber}`}
            </Text>
          </View>
          {isT20Powerplay && (
            <View
              style={[
                styles.powerplayPill,
                { backgroundColor: COLORS.secondaryMuted, borderColor: COLORS.secondary },
              ]}
            >
              <Text style={[styles.powerplayPillText, { color: COLORS.secondary }]}>P1</Text>
            </View>
          )}
          {innings.isFreeHit && !innings.isCompleted && (
            <View style={[styles.freeHitPill, { backgroundColor: COLORS.primary }]}>
              <Text style={[styles.freeHitPillText, { color: COLORS.textInverse }]}>
                ⚡ FREE HIT
              </Text>
            </View>
          )}
        </View>

        <View
          style={[
            styles.runRatePill,
            { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
          ]}
        >
          <Text style={[styles.runRateLabel, { color: COLORS.textTertiary }]}>CRR</Text>
          <Text style={[styles.runRateValue, { color: COLORS.primary }]}>{crr}</Text>
        </View>
      </View>

      {/* Main Broadcast Score */}
      <View style={styles.scoreRow}>
        <View style={styles.bigScoreGroup}>
          <Text style={[styles.bigScoreText, { color: COLORS.textPrimary }]}>
            {innings.totalRuns}
            <Text style={[styles.bigWicketText, { color: COLORS.primary }]}>
              /{innings.totalWickets}
            </Text>
          </Text>
          <Text style={[styles.oversCounterText, { color: COLORS.textSecondary }]}>
            ({oversStr}{' '}
            <Text style={{ color: COLORS.textTertiary }}>/ {innings.totalOvers} ov</Text>)
          </Text>
        </View>

        {targetInfo && (
          <View
            style={[
              styles.targetBanner,
              { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
            ]}
          >
            <Text style={[styles.targetMain, { color: COLORS.textPrimary }]}>
              Need <Text style={{ color: COLORS.primary, fontWeight: '900' }}>{targetInfo.required}</Text> in{' '}
              {targetInfo.remainingBalls}b
            </Text>
            <Text style={[styles.targetSub, { color: COLORS.textTertiary }]}>
              RRR: {targetInfo.rrr} • Target: {innings.targetRuns}
            </Text>
          </View>
        )}
      </View>

      {/* Current Over Deliveries */}
      <View style={[styles.timelineRow, { borderColor: COLORS.cardBorder }]}>
        <Text style={[styles.timelineTitle, { color: COLORS.textTertiary }]}>
          OVER {currentOverIndex + 1}
        </Text>
        <View style={styles.ballBubblesRow}>
          {currentOverDeliveries.map((del, i) => renderBallBubble(del, i))}
          {Array.from({ length: remainingSlotsInOver }).map((_, idx) => (
            <View
              key={`empty_${idx}`}
              style={[
                styles.emptyBallSlot,
                { borderColor: COLORS.cardBorderHighlight },
              ]}
            />
          ))}
        </View>
      </View>

      {/* Live Players Strip */}
      <View style={styles.liveStrip}>
        <View
          style={[
            styles.playerTile,
            {
              backgroundColor: COLORS.primaryMuted,
              borderColor: COLORS.cardBorderAccent,
            },
          ]}
        >
          <View style={styles.playerTileLeft}>
            <Text style={styles.strikerIcon}>🏏</Text>
            <View>
              <Text style={[styles.strikerName, { color: COLORS.primary }]} numberOfLines={1}>
                {striker.name}*
              </Text>
              <Text style={[styles.boundaryStats, { color: COLORS.textTertiary }]}>
                {striker.fours}x4 • {striker.sixes}x6
              </Text>
            </View>
          </View>
          <View style={styles.playerTileRight}>
            <Text style={[styles.strikerScore, { color: COLORS.textPrimary }]}>
              {striker.runs}
            </Text>
            <Text style={[styles.ballsFaced, { color: COLORS.textTertiary }]}>
              ({striker.balls}b) SR {striker.strikeRate}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.playerTile,
            { backgroundColor: COLORS.surface, borderColor: 'transparent' },
          ]}
        >
          <View style={styles.playerTileLeft}>
            <Text style={[styles.nonStrikerDot, { color: COLORS.textTertiary }]}>•</Text>
            <View>
              <Text
                style={[styles.nonStrikerName, { color: COLORS.textSecondary }]}
                numberOfLines={1}
              >
                {nonStriker.name}
              </Text>
              <Text style={[styles.boundaryStats, { color: COLORS.textTertiary }]}>
                {nonStriker.fours}x4 • {nonStriker.sixes}x6
              </Text>
            </View>
          </View>
          <View style={styles.playerTileRight}>
            <Text style={[styles.nonStrikerScore, { color: COLORS.textSecondary }]}>
              {nonStriker.runs}
            </Text>
            <Text style={[styles.ballsFaced, { color: COLORS.textTertiary }]}>
              ({nonStriker.balls}b) SR {nonStriker.strikeRate}
            </Text>
          </View>
        </View>

        {/* Bowler (tappable to change mid-over) */}
        <TouchableOpacity
          activeOpacity={onPressChangeBowler ? 0.75 : 1}
          onPress={onPressChangeBowler}
          disabled={!onPressChangeBowler}
          style={[
            styles.playerTile,
            {
              backgroundColor: COLORS.surface,
              borderColor: COLORS.cardBorder,
            },
          ]}
        >
          <View style={styles.playerTileLeft}>
            <Text style={styles.bowlerIcon}>⚾</Text>
            <View>
              <Text style={[styles.bowlerName, { color: COLORS.textPrimary }]} numberOfLines={1}>
                {bowler.name}
              </Text>
              <Text style={[styles.bowlerEcon, { color: COLORS.textTertiary }]}>
                {bowler.overs} ov • {bowler.maidens}M • {bowler.economy} econ
              </Text>
            </View>
          </View>
          <View style={styles.playerTileRight}>
            <Text style={[styles.bowlerWickets, { color: COLORS.wicketRed }]}>
              {bowler.wickets}
              <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
                -{bowler.runsConceded}
              </Text>
            </Text>
            {onPressChangeBowler && (
              <Text style={[styles.tapChangeHint, { color: COLORS.secondary }]}>Change</Text>
            )}
          </View>
        </TouchableOpacity>
      </View>

      {/* Partnership & Extras Footer */}
      <View style={styles.metaFooter}>
        <Text style={[styles.metaFooterText, { color: COLORS.textTertiary }]}>
          Partnership: <Text style={{ color: COLORS.textPrimary, fontWeight: '800' }}>{partnershipRuns}</Text> ({partnershipBalls}b)
        </Text>
        <Text style={[styles.metaFooterText, { color: COLORS.textTertiary }]}>
          Extras: <Text style={{ color: COLORS.textPrimary, fontWeight: '800' }}>{innings.extras.total}</Text>
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  broadcastCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.xs,
    borderWidth: 1,
  },
  topRibbon: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teamBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexWrap: 'wrap',
  },
  teamEmoji: {
    fontSize: 16,
  },
  colorIndicator: {
    width: 5,
    height: 14,
    borderRadius: 3,
  },
  teamNameTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.4,
    maxWidth: 140,
  },
  inningsPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  inningsPillText: {
    fontSize: 9,
    fontWeight: '800',
  },
  powerplayPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  powerplayPillText: {
    fontSize: 9,
    fontWeight: '900',
  },
  freeHitPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  freeHitPillText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  runRatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 4,
  },
  runRateLabel: {
    fontSize: 10,
    fontWeight: '800',
  },
  runRateValue: {
    fontSize: 12,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginVertical: SPACING.xs,
  },
  bigScoreGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  bigScoreText: {
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  bigWicketText: {
    fontSize: 32,
    fontWeight: '900',
  },
  oversCounterText: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  targetBanner: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'flex-end',
  },
  targetMain: {
    fontSize: 12,
    fontWeight: '800',
  },
  targetSub: {
    fontSize: 10,
    marginTop: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginVertical: 4,
    gap: 10,
  },
  timelineTitle: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  ballBubblesRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  ballBubble: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ballBubbleText: {
    fontSize: 11,
    fontWeight: '900',
  },
  emptyBallSlot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderStyle: 'dashed',
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  liveStrip: {
    marginTop: 6,
    gap: 4,
  },
  playerTile: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  playerTileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  strikerIcon: {
    fontSize: 14,
  },
  nonStrikerDot: {
    fontSize: 16,
    width: 14,
    textAlign: 'center',
  },
  bowlerIcon: {
    fontSize: 12,
  },
  strikerName: {
    fontSize: 13,
    fontWeight: '900',
  },
  nonStrikerName: {
    fontSize: 13,
    fontWeight: '700',
  },
  bowlerName: {
    fontSize: 13,
    fontWeight: '800',
  },
  boundaryStats: {
    fontSize: 10,
    marginTop: 1,
  },
  bowlerEcon: {
    fontSize: 10,
    marginTop: 1,
  },
  playerTileRight: {
    alignItems: 'flex-end',
  },
  strikerScore: {
    fontSize: 14,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  nonStrikerScore: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  bowlerWickets: {
    fontSize: 14,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  tapChangeHint: {
    fontSize: 9,
    fontWeight: '800',
  },
  ballsFaced: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  metaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 6,
  },
  metaFooterText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
