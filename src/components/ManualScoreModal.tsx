import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { ThemeColors, SPACING, RADIUS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { InningsState, BatterStats, BowlerStats } from '../types';
import { confirmAction, showMessage } from '../utils/alerts';

interface ManualScoreModalProps {
  visible: boolean;
  innings: InningsState;
  ballsPerOver?: number;
  onSave: (updatedInnings: InningsState) => void;
  onClose: () => void;
}

export const ManualScoreModal: React.FC<ManualScoreModalProps> = ({
  visible,
  innings,
  ballsPerOver = 6,
  onSave,
  onClose,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = React.useMemo(() => createStyles(COLORS), [COLORS]);
  const bpo = ballsPerOver || 6;

  const [totalRuns, setTotalRuns] = useState<string>(innings.totalRuns.toString());
  const [totalWickets, setTotalWickets] = useState<string>(innings.totalWickets.toString());
  const [completedOvers, setCompletedOvers] = useState<string>(
    Math.floor(innings.legalBalls / bpo).toString()
  );
  const [ballsInOver, setBallsInOver] = useState<string>(
    (innings.legalBalls % bpo).toString()
  );

  // Extras
  const [wides, setWides] = useState<string>(innings.extras.wides.toString());
  const [noBalls, setNoBalls] = useState<string>(innings.extras.noBalls.toString());
  const [byes, setByes] = useState<string>(innings.extras.byes.toString());
  const [legByes, setLegByes] = useState<string>(innings.extras.legByes.toString());

  // Batters editable copies
  const [batters, setBatters] = useState<Record<string, BatterStats>>({ ...innings.batters });
  const [bowlers, setBowlers] = useState<Record<string, BowlerStats>>({ ...innings.bowlers });

  useEffect(() => {
    if (visible) {
      setTotalRuns(innings.totalRuns.toString());
      setTotalWickets(innings.totalWickets.toString());
      setCompletedOvers(Math.floor(innings.legalBalls / bpo).toString());
      setBallsInOver((innings.legalBalls % bpo).toString());
      setWides(innings.extras.wides.toString());
      setNoBalls(innings.extras.noBalls.toString());
      setByes(innings.extras.byes.toString());
      setLegByes(innings.extras.legByes.toString());
      setBatters({ ...innings.batters });
      setBowlers({ ...innings.bowlers });
    }
  }, [visible, innings, bpo]);

  const updateBatter = (playerId: string, field: keyof BatterStats, value: number) => {
    setBatters((prev) => {
      const b = prev[playerId];
      if (!b) return prev;
      const updated = { ...b, [field]: value };
      if (updated.balls > 0) {
        updated.strikeRate = Number(((updated.runs / updated.balls) * 100).toFixed(1));
      }
      return { ...prev, [playerId]: updated };
    });
  };

  const updateBowler = (playerId: string, field: keyof BowlerStats, value: number) => {
    setBowlers((prev) => {
      const bw = prev[playerId];
      if (!bw) return prev;
      const updated = { ...bw, [field]: value };
      const overs = Math.floor(updated.ballsBowled / bpo) + (updated.ballsBowled % bpo) / bpo;
      updated.overs = Number(`${Math.floor(updated.ballsBowled / bpo)}.${updated.ballsBowled % bpo}`);
      updated.economy = overs > 0 ? Number((updated.runsConceded / overs).toFixed(2)) : 0;
      return { ...prev, [playerId]: updated };
    });
  };

  const handleSave = () => {
    const runsNum = parseInt(totalRuns, 10) || 0;
    const wktNum = parseInt(totalWickets, 10) || 0;
    const oversNum = parseInt(completedOvers, 10) || 0;
    const ballsNum = parseInt(ballsInOver, 10) || 0;

    const wNum = parseInt(wides, 10) || 0;
    const nbNum = parseInt(noBalls, 10) || 0;
    const bNum = parseInt(byes, 10) || 0;
    const lbNum = parseInt(legByes, 10) || 0;

    // Validation checks
    if (ballsNum >= bpo) {
      showMessage('Validation Error', `Balls in current over must be between 0 and ${bpo - 1}.`);
      return;
    }

    if (wktNum > (innings.maxWickets ?? 10)) {
      showMessage('Validation Error', `Maximum wickets in this innings is ${innings.maxWickets ?? 10}.`);
      return;
    }

    const calculatedBalls = oversNum * bpo + ballsNum;
    const sumBatterRuns = Object.values(batters).reduce((sum, b) => sum + b.runs, 0);
    const sumExtras = wNum + nbNum + bNum + lbNum + (innings.extras.penalties || 0);

    // Warning about inconsistency if batter runs + extras != total runs
    if (sumBatterRuns + sumExtras !== runsNum) {
      confirmAction(
        'Score Discrepancy',
        `Warning: Total runs (${runsNum}) does not match Batter Runs (${sumBatterRuns}) + Extras (${sumExtras} = ${sumBatterRuns + sumExtras}).\n\nDo you want to proceed anyway?`,
        () => {
          commitUpdate(runsNum, wktNum, calculatedBalls, wNum, nbNum, bNum, lbNum);
        },
        'Save Anyway'
      );
      return;
    }

    commitUpdate(runsNum, wktNum, calculatedBalls, wNum, nbNum, bNum, lbNum);
  };

  const commitUpdate = (
    runs: number,
    wickets: number,
    balls: number,
    w: number,
    nb: number,
    b: number,
    lb: number
  ) => {
    const updatedInnings: InningsState = {
      ...innings,
      totalRuns: runs,
      totalWickets: wickets,
      legalBalls: balls,
      extras: {
        wides: w,
        noBalls: nb,
        byes: b,
        legByes: lb,
        penalties: innings.extras.penalties,
        total: w + nb + b + lb + innings.extras.penalties,
      },
      batters,
      bowlers,
    };
    onSave(updatedInnings);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>MANUAL SCORE ENTRY</Text>
              <Text style={styles.subtitle}>Directly edit scores & statistics without data loss</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Team Score Overview */}
            <Text style={styles.sectionTitle}>TEAM TOTALS</Text>
            <View style={styles.gridRow}>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>TOTAL RUNS</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={totalRuns}
                  onChangeText={setTotalRuns}
                />
              </View>

              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>WICKETS</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={totalWickets}
                  onChangeText={setTotalWickets}
                />
              </View>
            </View>

            <View style={styles.gridRow}>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>COMPLETED OVERS</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={completedOvers}
                  onChangeText={setCompletedOvers}
                />
              </View>

              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>BALLS IN OVER (0-5)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={ballsInOver}
                  onChangeText={setBallsInOver}
                />
              </View>
            </View>

            {/* Extras Section */}
            <Text style={styles.sectionTitle}>EXTRAS</Text>
            <View style={styles.gridRow}>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>WIDES</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={wides}
                  onChangeText={setWides}
                />
              </View>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>NO BALLS</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={noBalls}
                  onChangeText={setNoBalls}
                />
              </View>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>BYES</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={byes}
                  onChangeText={setByes}
                />
              </View>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>LEG BYES</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={legByes}
                  onChangeText={setLegByes}
                />
              </View>
            </View>

            {/* Batters */}
            <Text style={styles.sectionTitle}>BATTER STATISTICS</Text>
            {Object.values(batters).map((b) => (
              <View key={b.playerId} style={styles.playerCard}>
                <Text style={styles.playerName}>{b.name}</Text>
                <View style={styles.playerStatsRow}>
                  <View style={styles.statInputBox}>
                    <Text style={styles.statLabel}>Runs</Text>
                    <TextInput
                      style={styles.smallInput}
                      keyboardType="number-pad"
                      value={b.runs.toString()}
                      onChangeText={(val) => updateBatter(b.playerId, 'runs', parseInt(val, 10) || 0)}
                    />
                  </View>
                  <View style={styles.statInputBox}>
                    <Text style={styles.statLabel}>Balls</Text>
                    <TextInput
                      style={styles.smallInput}
                      keyboardType="number-pad"
                      value={b.balls.toString()}
                      onChangeText={(val) => updateBatter(b.playerId, 'balls', parseInt(val, 10) || 0)}
                    />
                  </View>
                  <View style={styles.statInputBox}>
                    <Text style={styles.statLabel}>4s</Text>
                    <TextInput
                      style={styles.smallInput}
                      keyboardType="number-pad"
                      value={b.fours.toString()}
                      onChangeText={(val) => updateBatter(b.playerId, 'fours', parseInt(val, 10) || 0)}
                    />
                  </View>
                  <View style={styles.statInputBox}>
                    <Text style={styles.statLabel}>6s</Text>
                    <TextInput
                      style={styles.smallInput}
                      keyboardType="number-pad"
                      value={b.sixes.toString()}
                      onChangeText={(val) => updateBatter(b.playerId, 'sixes', parseInt(val, 10) || 0)}
                    />
                  </View>
                </View>
              </View>
            ))}

            {/* Bowlers */}
            <Text style={styles.sectionTitle}>BOWLER STATISTICS</Text>
            {Object.values(bowlers).map((bw) => (
              <View key={bw.playerId} style={styles.playerCard}>
                <Text style={styles.playerName}>{bw.name}</Text>
                <View style={styles.playerStatsRow}>
                  <View style={styles.statInputBox}>
                    <Text style={styles.statLabel}>Legal Balls</Text>
                    <TextInput
                      style={styles.smallInput}
                      keyboardType="number-pad"
                      value={bw.ballsBowled.toString()}
                      onChangeText={(val) => updateBowler(bw.playerId, 'ballsBowled', parseInt(val, 10) || 0)}
                    />
                  </View>
                  <View style={styles.statInputBox}>
                    <Text style={styles.statLabel}>Runs</Text>
                    <TextInput
                      style={styles.smallInput}
                      keyboardType="number-pad"
                      value={bw.runsConceded.toString()}
                      onChangeText={(val) => updateBowler(bw.playerId, 'runsConceded', parseInt(val, 10) || 0)}
                    />
                  </View>
                  <View style={styles.statInputBox}>
                    <Text style={styles.statLabel}>Wickets</Text>
                    <TextInput
                      style={styles.smallInput}
                      keyboardType="number-pad"
                      value={bw.wickets.toString()}
                      onChangeText={(val) => updateBowler(bw.playerId, 'wickets', parseInt(val, 10) || 0)}
                    />
                  </View>
                  <View style={styles.statInputBox}>
                    <Text style={styles.statLabel}>Maidens</Text>
                    <TextInput
                      style={styles.smallInput}
                      keyboardType="number-pad"
                      value={bw.maidens.toString()}
                      onChangeText={(val) => updateBowler(bw.playerId, 'maidens', parseInt(val, 10) || 0)}
                    />
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>SAVE MANUAL CORRECTIONS</Text>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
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
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textTertiary,
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: SPACING.sm,
  },
  fieldBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  input: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    padding: 0,
  },
  playerCard: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  playerName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  playerStatsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statInputBox: {
    flex: 1,
    backgroundColor: COLORS.card,
    padding: 6,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.textTertiary,
    fontWeight: '700',
  },
  smallInput: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    padding: 0,
    marginTop: 2,
  },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    height: 50,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textInverse,
    letterSpacing: 1,
  },
});
