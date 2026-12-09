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
import { WicketType, Player, ExtraType } from '../types';

interface WicketModalProps {
  visible: boolean;
  isFreeHit?: boolean;
  strikerName: string;
  nonStrikerName: string;
  strikerId: string;
  nonStrikerId: string;
  availableBatters: Player[];
  fielders: Player[];
  onConfirm: (data: {
    wicketType: WicketType;
    dismissedPlayerId: string;
    assistedPlayerId?: string;
    assistedPlayerName?: string;
    newBatterId: string;
    newBatterName: string;
    runsCompleted?: number;
    extraType?: ExtraType;
  }) => void;
  onCancel: () => void;
}

const WICKET_TYPES: Array<{ type: WicketType; label: string; icon: string }> = [
  { type: 'CAUGHT', label: 'Caught', icon: '🧤' },
  { type: 'BOWLED', label: 'Bowled', icon: '🎯' },
  { type: 'LBW', label: 'LBW', icon: '🦵' },
  { type: 'RUN_OUT', label: 'Run Out', icon: '🏃' },
  { type: 'STUMPED', label: 'Stumped', icon: '⚡' },
  { type: 'HIT_WICKET', label: 'Hit Wicket', icon: '💥' },
  { type: 'OBSTRUCTING_FIELD', label: 'Obstructing', icon: '🚫' },
  { type: 'RETIRED_HURT', label: 'Retired Hurt', icon: '🩹' },
];

const FREE_HIT_ALLOWED: WicketType[] = [
  'RUN_OUT',
  'OBSTRUCTING_FIELD',
  'HIT_BALL_TWICE',
  'RETIRED_HURT',
];

export const WicketModal: React.FC<WicketModalProps> = ({
  visible,
  isFreeHit = false,
  strikerName,
  nonStrikerName,
  strikerId,
  nonStrikerId,
  availableBatters,
  fielders,
  onConfirm,
  onCancel,
}) => {
  // Never allow current batters at the crease in incoming batter selection
  const eligibleBatters = availableBatters.filter(
    (b) => b.id !== strikerId && b.id !== nonStrikerId
  );

  const [selectedType, setSelectedType] = useState<WicketType>(
    isFreeHit ? 'RUN_OUT' : 'CAUGHT'
  );
  const [deliveryExtraType, setDeliveryExtraType] = useState<'NONE' | 'WIDE' | 'NO_BALL'>('NONE');
  const [dismissedId, setDismissedId] = useState<string>(strikerId);
  const [assistedId, setAssistedId] = useState<string | undefined>(undefined);
  const [runsCompleted, setRunsCompleted] = useState<number>(0);
  const [selectedNewBatterId, setSelectedNewBatterId] = useState<string>(
    eligibleBatters[0]?.id || ''
  );

  useEffect(() => {
    if (visible) {
      setSelectedType(isFreeHit ? 'RUN_OUT' : 'CAUGHT');
      setDeliveryExtraType('NONE');
      setDismissedId(strikerId);
      setAssistedId(undefined);
      setRunsCompleted(0);
      setSelectedNewBatterId(eligibleBatters[0]?.id || '');
    }
  }, [visible, strikerId, nonStrikerId, isFreeHit, eligibleBatters.length]);

  const WIDE_ALLOWED: WicketType[] = ['STUMPED', 'RUN_OUT', 'HIT_WICKET', 'OBSTRUCTING_FIELD'];
  const NOBALL_ALLOWED: WicketType[] = ['RUN_OUT', 'OBSTRUCTING_FIELD', 'HIT_BALL_TWICE'];

  const isTypeDisabled = (type: WicketType): boolean => {
    if (isFreeHit && !FREE_HIT_ALLOWED.includes(type)) return true;
    if (deliveryExtraType === 'WIDE' && !WIDE_ALLOWED.includes(type)) return true;
    if (deliveryExtraType === 'NO_BALL' && !NOBALL_ALLOWED.includes(type)) return true;
    return false;
  };

  const handleDeliveryTypeChange = (dt: 'NONE' | 'WIDE' | 'NO_BALL') => {
    setDeliveryExtraType(dt);
    if (dt === 'WIDE' && !WIDE_ALLOWED.includes(selectedType)) {
      setSelectedType('STUMPED');
    } else if (dt === 'NO_BALL' && !NOBALL_ALLOWED.includes(selectedType)) {
      setSelectedType('RUN_OUT');
    }
  };

  const canSelectNonStriker =
    selectedType === 'RUN_OUT' ||
    selectedType === 'OBSTRUCTING_FIELD' ||
    selectedType === 'RETIRED_HURT';

  const handleSelectType = (type: WicketType) => {
    if (isTypeDisabled(type)) return;
    setSelectedType(type);
    if (
      type !== 'RUN_OUT' &&
      type !== 'OBSTRUCTING_FIELD' &&
      type !== 'RETIRED_HURT'
    ) {
      setDismissedId(strikerId);
      setRunsCompleted(0);
    }
  };

  const { colors: COLORS } = useTheme();
  const styles = React.useMemo(() => createStyles(COLORS), [COLORS]);

  const handleConfirm = () => {
    const newBatter = eligibleBatters.find((b) => b.id === selectedNewBatterId);
    const fielder = fielders.find((f) => f.id === assistedId);
    onConfirm({
      wicketType: selectedType,
      dismissedPlayerId: canSelectNonStriker ? dismissedId : strikerId,
      assistedPlayerId: assistedId,
      assistedPlayerName: fielder ? fielder.name : undefined,
      newBatterId: newBatter ? newBatter.id : '',
      newBatterName: newBatter ? newBatter.name : '',
      runsCompleted: selectedType === 'RUN_OUT' ? runsCompleted : 0,
      extraType: deliveryExtraType,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {isFreeHit ? '⚡ FREE HIT — WICKET' : 'OUT! WICKET FALL'}
            </Text>
            <TouchableOpacity onPress={onCancel} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {isFreeHit && (
              <View style={styles.freeHitNotice}>
                <Text style={styles.freeHitNoticeText}>
                  T20I Free Hit Rule: Bowled, Caught, LBW, Stumped & Hit Wicket are NOT out on a Free Hit. Only Run Out or Obstructing Field applies.
                </Text>
              </View>
            )}

            {/* Delivery Type (Normal, Wide, No-Ball) */}
            <Text style={styles.sectionLabel}>DELIVERY TYPE</Text>
            <View style={styles.batterChoiceRow}>
              {[
                { id: 'NONE' as const, label: 'Normal Ball' },
                { id: 'WIDE' as const, label: 'Wide Ball' },
                { id: 'NO_BALL' as const, label: 'No Ball' },
              ].map((dt) => (
                <TouchableOpacity
                  key={dt.id}
                  style={[
                    styles.runsChip,
                    deliveryExtraType === dt.id && styles.runsChipSelected,
                  ]}
                  onPress={() => handleDeliveryTypeChange(dt.id)}
                >
                  <Text
                    style={[
                      styles.runsChipText,
                      { fontSize: 12 },
                      deliveryExtraType === dt.id && styles.runsChipTextSelected,
                    ]}
                  >
                    {dt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 1. Select Dismissal Type */}
            <Text style={styles.sectionLabel}>HOW WAS THE BATTER OUT?</Text>
            <View style={styles.typesGrid}>
              {WICKET_TYPES.map((item) => {
                const isSelected = selectedType === item.type;
                const isDisabled = isTypeDisabled(item.type);
                return (
                  <TouchableOpacity
                    key={item.type}
                    disabled={isDisabled}
                    style={[
                      styles.typePill,
                      isSelected && styles.typePillSelected,
                      isDisabled && styles.typePillDisabled,
                    ]}
                    onPress={() => handleSelectType(item.type)}
                  >
                    <Text style={styles.typeIcon}>{item.icon}</Text>
                    <Text
                      style={[
                        styles.typeText,
                        isSelected && styles.typeTextSelected,
                        isDisabled && styles.typeTextDisabled,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 2. Who is dismissed (Non-striker only selectable for Run Out / Obstructing / Retired) */}
            <Text style={styles.sectionLabel}>WHO IS DISMISSED?</Text>
            <View style={styles.batterChoiceRow}>
              <TouchableOpacity
                style={[
                  styles.batterChoiceBtn,
                  (dismissedId === strikerId || !canSelectNonStriker) &&
                    styles.batterChoiceSelected,
                ]}
                onPress={() => setDismissedId(strikerId)}
              >
                <Text style={styles.batterChoiceSub}>STRIKER</Text>
                <Text style={styles.batterChoiceName}>{strikerName}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={!canSelectNonStriker}
                style={[
                  styles.batterChoiceBtn,
                  canSelectNonStriker &&
                    dismissedId === nonStrikerId &&
                    styles.batterChoiceSelected,
                  !canSelectNonStriker && styles.typePillDisabled,
                ]}
                onPress={() => setDismissedId(nonStrikerId)}
              >
                <Text style={styles.batterChoiceSub}>NON-STRIKER</Text>
                <Text style={styles.batterChoiceName}>{nonStrikerName}</Text>
              </TouchableOpacity>
            </View>

            {/* Completed Runs on Run Out */}
            {selectedType === 'RUN_OUT' && (
              <>
                <Text style={styles.sectionLabel}>RUNS COMPLETED BEFORE RUN OUT</Text>
                <View style={styles.batterChoiceRow}>
                  {[0, 1, 2, 3].map((r) => (
                    <TouchableOpacity
                      key={r}
                      style={[
                        styles.runsChip,
                        runsCompleted === r && styles.runsChipSelected,
                      ]}
                      onPress={() => setRunsCompleted(r)}
                    >
                      <Text
                        style={[
                          styles.runsChipText,
                          runsCompleted === r && styles.runsChipTextSelected,
                        ]}
                      >
                        {r}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* 3. Fielder / Assist (For Caught, Run Out, Stumped) */}
            {(selectedType === 'CAUGHT' ||
              selectedType === 'RUN_OUT' ||
              selectedType === 'STUMPED') && (
              <>
                <Text style={styles.sectionLabel}>
                  {selectedType === 'CAUGHT'
                    ? 'CATCH TAKEN BY'
                    : selectedType === 'RUN_OUT'
                    ? 'RUN OUT BY'
                    : 'STUMPED BY'}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.fieldersRow}>
                  {fielders.map((f) => {
                    const isFielderSelected = assistedId === f.id;
                    return (
                      <TouchableOpacity
                        key={f.id}
                        style={[
                          styles.fielderPill,
                          isFielderSelected && styles.fielderPillSelected,
                        ]}
                        onPress={() =>
                          setAssistedId(isFielderSelected ? undefined : f.id)
                        }
                      >
                        <Text
                          style={[
                            styles.fielderText,
                            isFielderSelected && styles.fielderTextSelected,
                          ]}
                        >
                          {f.shortName || f.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            )}

            {/* 4. Incoming Batter */}
            <Text style={styles.sectionLabel}>NEXT INCOMING BATTER</Text>
            {eligibleBatters.length === 0 ? (
              <Text style={styles.noBattersText}>No more batters available (Innings ends after this wicket)</Text>
            ) : (
              <View style={styles.incomingBattersList}>
                {eligibleBatters.map((b) => {
                  const isBatterSelected = selectedNewBatterId === b.id;
                  return (
                    <TouchableOpacity
                      key={b.id}
                      style={[
                        styles.incomingBatterItem,
                        isBatterSelected && styles.incomingBatterSelected,
                      ]}
                      onPress={() => setSelectedNewBatterId(b.id)}
                    >
                      <Text
                        style={[
                          styles.incomingBatterName,
                          isBatterSelected && styles.incomingBatterNameSelected,
                        ]}
                      >
                        {b.name}
                      </Text>
                      <Text style={styles.incomingBatterRole}>{b.role}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </ScrollView>

          {/* Confirm Button */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
              <Text style={styles.confirmBtnText}>CONFIRM WICKET</Text>
            </TouchableOpacity>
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
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.wicketRed,
    letterSpacing: 1,
  },
  closeBtn: {
    padding: 6,
  },
  closeBtnText: {
    fontSize: 18,
    color: COLORS.textSecondary,
    fontWeight: 'bold',
  },
  content: {
    padding: SPACING.lg,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textTertiary,
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  typesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  typePillSelected: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderColor: COLORS.wicketRed,
  },
  typePillDisabled: {
    opacity: 0.35,
  },
  typeTextDisabled: {
    color: COLORS.textTertiary,
  },
  freeHitNotice: {
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  freeHitNoticeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    lineHeight: 16,
  },
  runsChip: {
    flex: 1,
    backgroundColor: COLORS.surface,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  runsChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  runsChipText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  runsChipTextSelected: {
    color: COLORS.textInverse,
    fontWeight: '900',
  },
  typeIcon: {
    marginRight: 6,
    fontSize: 14,
  },
  typeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  typeTextSelected: {
    color: COLORS.wicketRed,
  },
  batterChoiceRow: {
    flexDirection: 'row',
    gap: 12,
  },
  batterChoiceBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  batterChoiceSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  batterChoiceSub: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textTertiary,
  },
  batterChoiceName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  fieldersRow: {
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  fielderPill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  fielderPillSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  fielderText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  fielderTextSelected: {
    color: COLORS.textInverse,
    fontWeight: '800',
  },
  incomingBattersList: {
    gap: 6,
  },
  incomingBatterItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  incomingBatterSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  incomingBatterName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  incomingBatterNameSelected: {
    color: COLORS.primary,
  },
  incomingBatterRole: {
    fontSize: 11,
    color: COLORS.textTertiary,
    fontWeight: '600',
  },
  noBattersText: {
    fontSize: 13,
    color: COLORS.warning,
    fontStyle: 'italic',
    paddingVertical: SPACING.sm,
  },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
  },
  confirmBtn: {
    backgroundColor: COLORS.wicketRed,
    height: 50,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
});
