import React from 'react';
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
import { Player, BowlerStats } from '../types';

interface BowlerChangeModalProps {
  visible: boolean;
  overNumber: number;
  lastBowlerId: string;
  maxOversPerBowler?: number;
  isMaiden: boolean;
  isMidOver?: boolean;
  bowlingTeamPlayers: Player[];
  bowlersStats: Record<string, BowlerStats>;
  onSelectBowler: (bowlerId: string, bowlerName: string) => void;
  onCancel?: () => void;
}

export const BowlerChangeModal: React.FC<BowlerChangeModalProps> = ({
  visible,
  overNumber,
  lastBowlerId,
  maxOversPerBowler = 4,
  isMaiden,
  isMidOver = false,
  bowlingTeamPlayers,
  bowlersStats,
  onSelectBowler,
  onCancel,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = React.useMemo(() => createStyles(COLORS), [COLORS]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {isMidOver ? 'CHANGE CURRENT BOWLER' : `OVER ${overNumber} COMPLETED`}
              </Text>
              {isMaiden && !isMidOver && (
                <Text style={styles.maidenBadge}>★ MAIDEN OVER BOWLED! ★</Text>
              )}
            </View>
          </View>

          <Text style={styles.instruction}>
            {isMidOver
              ? 'Select replacement bowler (Injury / Correction)'
              : `Select Bowler for Over ${overNumber + 1}`}
          </Text>
          <Text style={styles.subtext}>
            T20I Rule: Max {maxOversPerBowler} overs per bowler & no consecutive overs.
          </Text>

          <ScrollView style={styles.bowlerList} showsVerticalScrollIndicator={false}>
            {bowlingTeamPlayers.map((player) => {
              const isLastBowler = player.id === lastBowlerId;
              const stats = bowlersStats[player.id];
              const oversBowled = stats ? Math.floor(stats.ballsBowled / 6) : 0;
              const isQuotaFull = maxOversPerBowler > 0 && oversBowled >= maxOversPerBowler;
              const isDisabled = isLastBowler || isQuotaFull;

              return (
                <TouchableOpacity
                  key={player.id}
                  style={[
                    styles.bowlerItem,
                    isDisabled && styles.disabledBowlerItem,
                  ]}
                  disabled={isDisabled}
                  onPress={() => onSelectBowler(player.id, player.name)}
                >
                  <View style={styles.bowlerInfo}>
                    <Text
                      style={[
                        styles.bowlerName,
                        isDisabled && styles.disabledText,
                      ]}
                    >
                      {player.name}
                    </Text>
                    <Text style={styles.bowlerRole}>
                      {isQuotaFull
                        ? `Quota full (${oversBowled}/${maxOversPerBowler} ov)`
                        : isLastBowler
                        ? 'Bowled previous over'
                        : player.role}
                    </Text>
                  </View>

                  {stats ? (
                    <View style={styles.statsCol}>
                      <Text style={styles.figuresText}>
                        {stats.wickets}/{stats.runsConceded}
                      </Text>
                      <Text style={styles.oversText}>
                        {stats.overs} ov • {stats.economy}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.yetToBowlText}>Yet to bowl</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {isMidOver && onCancel && (
            <TouchableOpacity
              onPress={onCancel}
              style={{
                marginTop: SPACING.md,
                paddingVertical: 12,
                borderRadius: RADIUS.md,
                backgroundColor: COLORS.surface,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: COLORS.cardBorder,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textSecondary }}>
                CANCEL
              </Text>
            </TouchableOpacity>
          )}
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
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  maidenBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.fourYellow,
    marginTop: 4,
    textAlign: 'center',
  },
  instruction: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  subtext: {
    fontSize: 11,
    color: COLORS.textTertiary,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  bowlerList: {
    maxHeight: 320,
  },
  bowlerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  disabledBowlerItem: {
    opacity: 0.35,
    borderColor: 'transparent',
  },
  bowlerInfo: {
    flex: 1,
  },
  bowlerName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  bowlerRole: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  disabledText: {
    color: COLORS.textTertiary,
  },
  statsCol: {
    alignItems: 'flex-end',
  },
  figuresText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
  oversText: {
    fontSize: 11,
    color: COLORS.textTertiary,
  },
  yetToBowlText: {
    fontSize: 12,
    color: COLORS.textTertiary,
    fontStyle: 'italic',
  },
});
