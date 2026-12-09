import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SPACING, RADIUS, SHADOWS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { ExtraType } from '../types';

interface ScoringKeypadProps {
  onScoreRuns: (runs: number) => void;
  onExtra: (type: ExtraType) => void;
  onWicketPress: () => void;
  onUndoPress: () => void;
  onManualPress: () => void;
  onSwapStrikePress?: () => void;
  onChangeBowlerPress?: () => void;
  onPenaltyPress?: () => void;
  onEditLastPress?: () => void;
  onEndInningsPress?: () => void;
  canUndo: boolean;
}

export const ScoringKeypad: React.FC<ScoringKeypadProps> = ({
  onScoreRuns,
  onExtra,
  onWicketPress,
  onUndoPress,
  onManualPress,
  onSwapStrikePress,
  onChangeBowlerPress,
  onPenaltyPress,
  onEditLastPress,
  onEndInningsPress,
  canUndo,
}) => {
  const { colors: COLORS } = useTheme();

  return (
    <View
      style={[
        styles.keypadWrapper,
        SHADOWS.card,
        { backgroundColor: COLORS.card, borderColor: COLORS.cardBorder },
      ]}
    >
      {/* Row 1: Extras & Undo */}
      <View style={styles.extrasRow}>
        <TouchableOpacity
          style={[
            styles.extraBtn,
            { backgroundColor: COLORS.surface, borderColor: 'rgba(251, 146, 60, 0.45)' },
          ]}
          onPress={() => onExtra('WIDE')}
          activeOpacity={0.7}
        >
          <Text style={[styles.extraBtnText, { color: COLORS.extraOrange }]}>WD</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.extraBtn,
            { backgroundColor: COLORS.surface, borderColor: 'rgba(251, 146, 60, 0.45)' },
          ]}
          onPress={() => onExtra('NO_BALL')}
          activeOpacity={0.7}
        >
          <Text style={[styles.extraBtnText, { color: COLORS.extraOrange }]}>NB</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.extraBtn,
            { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
          ]}
          onPress={() => onExtra('BYE')}
          activeOpacity={0.7}
        >
          <Text style={[styles.extraBtnText, { color: COLORS.textPrimary }]}>BYE</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.extraBtn,
            { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
          ]}
          onPress={() => onExtra('LEG_BYE')}
          activeOpacity={0.7}
        >
          <Text style={[styles.extraBtnText, { color: COLORS.textPrimary }]}>LB</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.undoBtn,
            {
              backgroundColor: canUndo ? COLORS.goldMuted : COLORS.surface,
              borderColor: canUndo ? COLORS.warning : COLORS.cardBorder,
            },
            !canUndo && { opacity: 0.35 },
          ]}
          onPress={onUndoPress}
          disabled={!canUndo}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.undoBtnText,
              { color: canUndo ? COLORS.warning : COLORS.textTertiary },
            ]}
          >
            ↺ UNDO
          </Text>
        </TouchableOpacity>
      </View>

      {/* Row 2: Standard Runs (0, 1, 2, 3) */}
      <View style={styles.runsRow}>
        {[
          { runs: 0, label: 'DOT' },
          { runs: 1, label: 'RUN' },
          { runs: 2, label: 'RUNS' },
          { runs: 3, label: 'RUNS' },
        ].map((item) => (
          <TouchableOpacity
            key={item.runs}
            style={[
              styles.runPad,
              { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
            ]}
            onPress={() => onScoreRuns(item.runs)}
            activeOpacity={0.75}
          >
            <Text style={[styles.runNumber, { color: COLORS.textPrimary }]}>
              {item.runs}
            </Text>
            <Text style={[styles.runSub, { color: COLORS.textTertiary }]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Row 3: High Impact Actions (4, 6, WICKET, MANUAL) */}
      <View style={styles.bigRow}>
        {/* FOUR */}
        <TouchableOpacity
          style={[styles.bigActionBtn, { backgroundColor: COLORS.gold }]}
          onPress={() => onScoreRuns(4)}
          activeOpacity={0.8}
        >
          <Text style={styles.fourBtnText}>4</Text>
          <Text style={styles.fourBtnSub}>FOUR</Text>
        </TouchableOpacity>

        {/* SIX */}
        <TouchableOpacity
          style={[
            styles.bigActionBtn,
            { backgroundColor: COLORS.primary },
          ]}
          onPress={() => onScoreRuns(6)}
          activeOpacity={0.8}
        >
          <Text style={[styles.sixBtnText, { color: COLORS.textInverse }]}>6</Text>
          <Text style={[styles.sixBtnSub, { color: COLORS.textInverse }]}>SIX</Text>
        </TouchableOpacity>

        {/* WICKET */}
        <TouchableOpacity
          style={[styles.bigActionBtn, { backgroundColor: COLORS.wicketRed }]}
          onPress={onWicketPress}
          activeOpacity={0.8}
        >
          <Text style={styles.wicketBtnText}>OUT</Text>
          <Text style={styles.wicketBtnSub}>WICKET</Text>
        </TouchableOpacity>

        {/* MANUAL ENTRY */}
        <TouchableOpacity
          style={[
            styles.bigActionBtn,
            { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.cardBorder },
          ]}
          onPress={onManualPress}
          activeOpacity={0.75}
        >
          <Text style={[styles.manualBtnIcon, { color: COLORS.secondary }]}>✎</Text>
          <Text style={[styles.manualBtnText, { color: COLORS.secondary }]}>MANUAL</Text>
        </TouchableOpacity>
      </View>

      {/* Row 4: Match Control Utility Strip */}
      <View style={styles.utilityRow}>
        {onSwapStrikePress && (
          <TouchableOpacity
            style={[
              styles.utilityBtn,
              { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
            ]}
            onPress={onSwapStrikePress}
          >
            <Text style={[styles.utilityBtnText, { color: COLORS.textSecondary }]}>
              ⇄ Swap Strike
            </Text>
          </TouchableOpacity>
        )}

        {onChangeBowlerPress && (
          <TouchableOpacity
            style={[
              styles.utilityBtn,
              { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
            ]}
            onPress={onChangeBowlerPress}
          >
            <Text style={[styles.utilityBtnText, { color: COLORS.textSecondary }]}>
              ⚾ Bowler
            </Text>
          </TouchableOpacity>
        )}

        {onPenaltyPress && (
          <TouchableOpacity
            style={[
              styles.utilityBtn,
              { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
            ]}
            onPress={onPenaltyPress}
          >
            <Text style={[styles.utilityBtnText, { color: COLORS.secondary }]}>
              +5 Pen
            </Text>
          </TouchableOpacity>
        )}

        {onEditLastPress && canUndo && (
          <TouchableOpacity
            style={[
              styles.utilityBtn,
              { backgroundColor: COLORS.surface, borderColor: COLORS.primary },
            ]}
            onPress={onEditLastPress}
          >
            <Text style={[styles.utilityBtnText, { color: COLORS.primary }]}>
              ✎ Edit Last
            </Text>
          </TouchableOpacity>
        )}

        {onEndInningsPress && (
          <TouchableOpacity
            style={[
              styles.utilityBtn,
              { backgroundColor: COLORS.surface, borderColor: COLORS.cardBorder },
            ]}
            onPress={onEndInningsPress}
          >
            <Text style={[styles.utilityBtnText, { color: COLORS.wicketRed }]}>
              End Inn
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  keypadWrapper: {
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderWidth: 1,
  },
  extrasRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.sm,
  },
  extraBtn: {
    flex: 1,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  extraBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  undoBtn: {
    flex: 1.3,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  undoBtnText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  runsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.sm,
  },
  runPad: {
    flex: 1,
    height: 58,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  runNumber: {
    fontSize: 24,
    fontWeight: '900',
  },
  runSub: {
    fontSize: 9,
    fontWeight: '800',
    marginTop: -2,
    letterSpacing: 0.5,
  },
  bigRow: {
    flexDirection: 'row',
    gap: 8,
  },
  bigActionBtn: {
    flex: 1,
    height: 62,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fourBtnText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0B0F17',
  },
  fourBtnSub: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0B0F17',
    marginTop: -2,
  },
  sixBtnText: {
    fontSize: 24,
    fontWeight: '900',
  },
  sixBtnSub: {
    fontSize: 9,
    fontWeight: '900',
    marginTop: -2,
  },
  wicketBtnText: {
    fontSize: 19,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  wicketBtnSub: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FEE2E2',
    marginTop: -2,
  },
  manualBtnIcon: {
    fontSize: 18,
  },
  manualBtnText: {
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
  },
  utilityRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: SPACING.sm,
  },
  utilityBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilityBtnText: {
    fontSize: 11,
    fontWeight: '800',
  },
});
