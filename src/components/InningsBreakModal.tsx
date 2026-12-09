import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { ThemeColors, SPACING, RADIUS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { InningsState, Team, Player } from '../types';
import { CricketScoringEngine } from '../scoring/scoringEngine';

interface InningsBreakModalProps {
  visible: boolean;
  firstInnings: InningsState;
  battingTeam1: Team;
  bowlingTeam2: Team; // team scheduled to bat next (unless follow-on enforced)
  ballsPerOver?: number;
  inningsNumberLabel?: string;
  targetLabelOverride?: string;
  targetValueOverride?: string;
  subtextOverride?: string;
  ctaLabelOverride?: string;
  canFollowOn?: boolean;
  onEnforceFollowOn?: (openingStrikerId: string, openingNonStrikerId: string, openingBowlerId: string) => void;
  onStartSecondInnings: (openingStrikerId: string, openingNonStrikerId: string, openingBowlerId: string) => void;
}

export const InningsBreakModal: React.FC<InningsBreakModalProps> = ({
  visible,
  firstInnings,
  battingTeam1,
  bowlingTeam2,
  ballsPerOver = 6,
  inningsNumberLabel,
  targetLabelOverride,
  targetValueOverride,
  subtextOverride,
  ctaLabelOverride,
  canFollowOn = false,
  onEnforceFollowOn,
  onStartSecondInnings,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = React.useMemo(() => createStyles(COLORS), [COLORS]);

  const target = firstInnings.totalRuns + 1;
  const oversStr = CricketScoringEngine.formatOvers(firstInnings.legalBalls, ballsPerOver);

  const team2Players: Player[] = bowlingTeam2.players || [];
  const team1Players: Player[] = battingTeam1.players || [];

  const [strikerId, setStrikerId] = useState<string>(team2Players[0]?.id || '');
  const [nonStrikerId, setNonStrikerId] = useState<string>(team2Players[1]?.id || '');
  const [openingBowlerId, setOpeningBowlerId] = useState<string>(team1Players[team1Players.length - 1]?.id || team1Players[0]?.id || '');

  useEffect(() => {
    if (visible) {
      setStrikerId(team2Players[0]?.id || '');
      setNonStrikerId(team2Players[1]?.id || '');
      setOpeningBowlerId(
        team1Players[team1Players.length - 1]?.id || team1Players[0]?.id || ''
      );
    }
  }, [visible, bowlingTeam2.id, battingTeam1.id]);

  const handleSelectStriker = (id: string) => {
    if (id === nonStrikerId) {
      setNonStrikerId(strikerId);
    }
    setStrikerId(id);
  };

  const handleSelectNonStriker = (id: string) => {
    if (id === strikerId) return;
    setNonStrikerId(id);
  };

  const handleStart = () => {
    onStartSecondInnings(strikerId, nonStrikerId, openingBowlerId);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <Text style={styles.badgeText}>INNINGS BREAK</Text>
            <Text style={styles.title}>
              {battingTeam1.name} {inningsNumberLabel || `${firstInnings.inningsNumber}${firstInnings.inningsNumber === 1 ? 'st' : firstInnings.inningsNumber === 2 ? 'nd' : 'rd'} Innings`}{' '}
              {firstInnings.isDeclared ? 'Declared' : 'Complete'}
            </Text>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreText}>
                {firstInnings.totalRuns}/{firstInnings.totalWickets}
              </Text>
              <Text style={styles.oversText}>({oversStr} ov)</Text>
            </View>

            <View style={styles.targetBox}>
              <Text style={styles.targetLabel}>
                {targetLabelOverride || `TARGET FOR ${bowlingTeam2.name.toUpperCase()}`}
              </Text>
              <Text style={styles.targetRuns}>{targetValueOverride || `${target} RUNS`}</Text>
              <Text style={styles.targetSub}>
                {subtextOverride ||
                  `Required Run Rate: ${(
                    target / Math.max(1, firstInnings.totalOvers)
                  ).toFixed(2)} RPO`}
              </Text>
            </View>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Opening Batters */}
            <Text style={styles.sectionTitle}>SELECT OPENING BATTERS ({bowlingTeam2.shortName})</Text>

            <Text style={styles.fieldLabel}>Striker (Facing 1st ball):</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.playerScroll}>
              {team2Players.map((p) => {
                const isSelected = strikerId === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.playerPill, isSelected && styles.playerPillSelected]}
                    onPress={() => handleSelectStriker(p.id)}
                  >
                    <Text style={[styles.playerPillText, isSelected && styles.playerPillTextSelected]}>
                      {p.shortName || p.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.fieldLabel}>Non-Striker:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.playerScroll}>
              {team2Players
                .filter((p) => p.id !== strikerId)
                .map((p) => {
                  const isSelected = nonStrikerId === p.id;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[
                        styles.playerPill,
                        isSelected && styles.playerPillSelected,
                      ]}
                      onPress={() => handleSelectNonStriker(p.id)}
                    >
                      <Text style={[styles.playerPillText, isSelected && styles.playerPillTextSelected]}>
                        {p.shortName || p.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>

            {/* Opening Bowler */}
            <Text style={styles.sectionTitle}>SELECT OPENING BOWLER ({battingTeam1.shortName})</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.playerScroll}>
              {team1Players.map((p) => {
                const isSelected = openingBowlerId === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.playerPill, isSelected && styles.playerPillSelected]}
                    onPress={() => setOpeningBowlerId(p.id)}
                  >
                    <Text style={[styles.playerPillText, isSelected && styles.playerPillTextSelected]}>
                      {p.shortName || p.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.startBtn} onPress={handleStart}>
              <Text style={styles.startBtnText}>
                {ctaLabelOverride || 'START 2ND INNINGS (CHASE)'}
              </Text>
            </TouchableOpacity>
            {canFollowOn && onEnforceFollowOn && (
              <TouchableOpacity
                style={[styles.startBtn, styles.followOnBtn]}
                onPress={() => onEnforceFollowOn(strikerId, nonStrikerId, openingBowlerId)}
              >
                <Text style={styles.followOnBtnText}>
                  ENFORCE FOLLOW-ON ({battingTeam1.shortName} BATS AGAIN)
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '90%',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  header: {
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: SPACING.xs,
  },
  scoreText: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  oversText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginLeft: 6,
  },
  targetBox: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    width: '100%',
  },
  targetLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textTertiary,
    letterSpacing: 1,
  },
  targetRuns: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
  },
  targetSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  content: {
    padding: SPACING.lg,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textTertiary,
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    marginBottom: 4,
  },
  playerScroll: {
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  playerPill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  playerPillSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  playerPillDisabled: {
    opacity: 0.35,
  },
  playerPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  playerPillTextSelected: {
    color: COLORS.textInverse,
    fontWeight: '900',
  },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    gap: 8,
  },
  startBtn: {
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.textInverse,
    letterSpacing: 1,
  },
  followOnBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.secondary,
  },
  followOnBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.secondary,
    letterSpacing: 0.5,
  },
});
