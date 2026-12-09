import React, { useState } from 'react';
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
import { Match, Player } from '../types';
import { ExportService } from '../services/exportService';

interface MatchResultModalProps {
  visible: boolean;
  match: Match;
  onClose: () => void;
  onSelectPOM: (playerId: string) => void;
  onStartSuperOver?: () => void;
}

export const MatchResultModal: React.FC<MatchResultModalProps> = ({
  visible,
  match,
  onClose,
  onSelectPOM,
  onStartSuperOver,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = React.useMemo(() => createStyles(COLORS), [COLORS]);

  const [selectedPomId, setSelectedPomId] = useState<string>(
    match.playerOfTheMatchId || ''
  );

  const bpo = match.rules?.ballsPerOver || 6;
  const inn1 = match.innings[0];
  const inn2 = match.innings[1];
  const inn1Team = inn1
    ? inn1.battingTeamId === match.team1.id
      ? match.team1
      : match.team2
    : match.team1;
  const inn2Team = inn2
    ? inn2.battingTeamId === match.team1.id
      ? match.team1
      : match.team2
    : match.team2;

  let winnerTitle = 'MATCH TIED';
  let winnerSubtitle = '';
  let isTied = false;

  if (match.winType === 'DRAW') {
    winnerTitle = 'MATCH DRAWN';
    winnerSubtitle = 'No outright result in allocated time';
  } else if (match.winType === 'SUPER_OVER' && match.winnerTeamId) {
    const winTeam = match.winnerTeamId === match.team1.id ? match.team1 : match.team2;
    winnerTitle = `${winTeam.name.toUpperCase()} WON!`;
    winnerSubtitle = 'Won in the Super Over!';
  } else if (match.format === 'TEST') {
    const t1Total = match.innings
      .filter((i) => i.battingTeamId === match.team1.id)
      .reduce((acc, i) => acc + i.totalRuns, 0);
    const t2Total = match.innings
      .filter((i) => i.battingTeamId === match.team2.id)
      .reduce((acc, i) => acc + i.totalRuns, 0);
    if (match.winnerTeamId) {
      const winTeam = match.winnerTeamId === match.team1.id ? match.team1 : match.team2;
      winnerTitle = `${winTeam.name.toUpperCase()} WON!`;
      if (match.winType === 'INNINGS_AND_RUNS' && match.winMargin !== undefined) {
        winnerSubtitle = `Won by an innings and ${match.winMargin} run${match.winMargin === 1 ? '' : 's'}`;
      } else if (match.winType === 'WICKETS' && match.winMargin !== undefined) {
        winnerSubtitle = `Won by ${match.winMargin} wicket${match.winMargin === 1 ? '' : 's'}`;
      } else if (match.winType === 'RUNS' && match.winMargin !== undefined) {
        winnerSubtitle = `Won by ${match.winMargin} run${match.winMargin === 1 ? '' : 's'}`;
      } else {
        winnerSubtitle = 'Test match result recorded';
      }
    } else if (t1Total === t2Total && match.innings.length >= 4) {
      winnerTitle = 'TEST MATCH TIED!';
      winnerSubtitle = 'Scores level after all completed innings!';
    }
  } else if (inn1 && inn2) {
    if (inn2.totalRuns >= inn1.totalRuns + 1) {
      const maxWickets = inn2.maxWickets ?? 10;
      const wicketsRemaining = Math.max(0, maxWickets - inn2.totalWickets);
      const ballsLeft = Math.max(0, inn2.totalOvers * bpo - inn2.legalBalls);
      winnerTitle = `${inn2Team.name.toUpperCase()} WON!`;
      winnerSubtitle = `Won by ${wicketsRemaining} wicket${wicketsRemaining === 1 ? '' : 's'} (${ballsLeft} balls remaining)`;
    } else if (inn2.isCompleted && inn2.totalRuns < inn1.totalRuns) {
      const runMargin = inn1.totalRuns - inn2.totalRuns;
      winnerTitle = `${inn1Team.name.toUpperCase()} WON!`;
      winnerSubtitle = `Won by ${runMargin} run${runMargin === 1 ? '' : 's'}`;
    } else if (inn2.isCompleted && inn2.totalRuns === inn1.totalRuns) {
      if (match.innings.length >= 4) {
        const so1 = match.innings[match.innings.length - 2];
        const so2 = match.innings[match.innings.length - 1];
        const so1Team = so1.battingTeamId === match.team1.id ? match.team1 : match.team2;
        const so2Team = so2.battingTeamId === match.team1.id ? match.team1 : match.team2;
        if (so2.totalRuns > so1.totalRuns) {
          winnerTitle = `${so2Team.name.toUpperCase()} WON!`;
          winnerSubtitle = `Won Super Over by ${Math.max(0, (so2.maxWickets ?? 2) - so2.totalWickets)} wickets`;
        } else if (so2.isCompleted && so2.totalRuns < so1.totalRuns) {
          winnerTitle = `${so1Team.name.toUpperCase()} WON!`;
          winnerSubtitle = `Won Super Over by ${so1.totalRuns - so2.totalRuns} run${so1.totalRuns - so2.totalRuns === 1 ? '' : 's'}`;
        } else {
          isTied = true;
          winnerTitle = 'SUPER OVER TIED!';
          winnerSubtitle = 'Scores level again — play another Super Over!';
        }
      } else {
        isTied = true;
        winnerTitle = 'MATCH TIED!';
        winnerSubtitle = 'Scores are level at the end of both innings!';
      }
    }
  }

  // All players for Player of the Match
  const allPlayers: Player[] = [
    ...(match.team1.players || []),
    ...(match.team2.players || []),
  ];

  const handlePomChange = (playerId: string) => {
    setSelectedPomId(playerId);
    onSelectPOM(playerId);
  };

  const handleShare = () => {
    ExportService.shareMatch(match);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <Text style={styles.trophyEmoji}>🏆</Text>
            <Text style={styles.winnerTitle}>{winnerTitle}</Text>
            <Text style={styles.winnerSubtitle}>{winnerSubtitle}</Text>

            {/* Score comparison pill */}
            {inn1 && inn2 && (
              <View style={styles.scoresRow}>
                <View style={styles.teamScoreBox}>
                  <Text style={styles.teamShort}>{inn1Team.shortName}</Text>
                  <Text style={styles.scoreText}>
                    {inn1.totalRuns}/{inn1.totalWickets}
                  </Text>
                </View>
                <Text style={styles.vsText}>vs</Text>
                <View style={styles.teamScoreBox}>
                  <Text style={styles.teamShort}>{inn2Team.shortName}</Text>
                  <Text style={styles.scoreText}>
                    {inn2.totalRuns}/{inn2.totalWickets}
                  </Text>
                </View>
              </View>
            )}
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Super Over Prompt if Tied */}
            {isTied && onStartSuperOver && (
              <View style={styles.superOverCard}>
                <Text style={styles.superOverTitle}>⚡ SUPER OVER</Text>
                <Text style={styles.superOverDesc}>
                  Play a 1-over eliminator to determine the match winner!
                </Text>
                <TouchableOpacity
                  style={styles.superOverBtn}
                  onPress={onStartSuperOver}
                >
                  <Text style={styles.superOverBtnText}>START SUPER OVER</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Player of the Match Selector */}
            <Text style={styles.sectionTitle}>PLAYER OF THE MATCH (POM)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pomScroll}>
              {allPlayers.map((p) => {
                const isSelected = selectedPomId === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.pomPill, isSelected && styles.pomPillSelected]}
                    onPress={() => handlePomChange(p.id)}
                  >
                    <Text style={styles.pomMedal}>{isSelected ? '🥇' : '👤'}</Text>
                    <Text
                      style={[styles.pomName, isSelected && styles.pomNameSelected]}
                    >
                      {p.shortName || p.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </ScrollView>

          {/* Action buttons */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
              <Text style={styles.shareBtnText}>📤 SHARE SCORECARD</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>VIEW FULL SCORECARD</Text>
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
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  header: {
    alignItems: 'center',
    padding: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  trophyEmoji: {
    fontSize: 48,
    marginBottom: 6,
  },
  winnerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
    textAlign: 'center',
  },
  winnerSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  scoresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    gap: SPACING.md,
  },
  teamScoreBox: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  teamShort: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textTertiary,
  },
  scoreText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  vsText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textTertiary,
  },
  content: {
    padding: SPACING.lg,
  },
  superOverCard: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.wicketRed,
    marginBottom: SPACING.lg,
    alignItems: 'center',
  },
  superOverTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.wicketRed,
  },
  superOverDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: SPACING.md,
  },
  superOverBtn: {
    backgroundColor: COLORS.wicketRed,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  superOverBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textTertiary,
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  pomScroll: {
    flexDirection: 'row',
  },
  pomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  pomPillSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pomMedal: {
    fontSize: 14,
    marginRight: 6,
  },
  pomName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  pomNameSelected: {
    color: COLORS.textInverse,
    fontWeight: '900',
  },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    gap: 10,
  },
  shareBtn: {
    backgroundColor: COLORS.surface,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  shareBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  doneBtn: {
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textInverse,
    letterSpacing: 1,
  },
});
