import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Share,
} from 'react-native';
import { ThemeColors, SPACING, RADIUS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Header } from '../components/Header';
import { Match } from '../types';
import { CricketScoringEngine } from '../scoring/scoringEngine';
import { ExportService } from '../services/exportService';
import { showMessage } from '../utils/alerts';

interface ScorecardDetailScreenProps {
  match: Match;
  onBack: () => void;
}

export const ScorecardDetailScreen: React.FC<ScorecardDetailScreenProps> = ({
  match,
  onBack,
}) => {
  const { colors: theme } = useTheme();
  const styles = React.useMemo(() => createStyles(theme), [theme]);
  const [selectedInningsIndex, setSelectedInningsIndex] = useState<number>(0);

  const bpo = match.rules?.ballsPerOver || 6;
  const inn = match.innings[selectedInningsIndex] || match.innings[0];
  const batTeam = inn.battingTeamId === match.team1.id ? match.team1 : match.team2;

  const oversStr = CricketScoringEngine.formatOvers(inn.legalBalls, bpo);
  const crr = CricketScoringEngine.calculateCRR(inn.totalRuns, inn.legalBalls, bpo);

  const handleShare = () => {
    ExportService.shareMatch(match);
  };

  const handleCopySummary = async () => {
    const text = ExportService.generateMatchSummaryText(match);
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        showMessage('Copied!', 'Match scorecard summary copied to clipboard.');
        return;
      } catch {
        // Fallback to Share
      }
    }
    await Share.share({ title: match.title, message: text });
  };

  const handlePrintPDF = async () => {
    const html = ExportService.generateScorecardHTML(match);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(html);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 300);
      } else {
        showMessage('Popup Blocked', 'Please allow popups to open the print-friendly scorecard.');
      }
      return;
    }
    try {
      const Print = require('expo-print');
      const Sharing = require('expo-sharing');
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      }
    } catch {
      showMessage('Print Error', 'Unable to generate PDF on this device.');
    }
  };

  const handleExportJSON = async () => {
    const json = ExportService.exportMatchJSON(match);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${match.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_backup.json`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    await Share.share({ title: `${match.title} JSON Backup`, message: json });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Header
        title="DETAILED SCORECARD"
        subtitle={match.title}
        showBack
        onBack={onBack}
        rightAction={{
          icon: 'share-social-outline',
          onPress: handleShare,
        }}
      />

      {/* Innings Switcher Selector */}
      {match.innings.length > 1 && (
        <View style={styles.inningsSelectorRow}>
          {match.innings.map((inng, idx) => {
            const team = inng.battingTeamId === match.team1.id ? match.team1 : match.team2;
            const isSelected = selectedInningsIndex === idx;
            const innTag =
              match.format !== 'TEST' && idx >= 2
                ? 'S/O'
                : `Inn ${inng.inningsNumber}`;
            return (
              <TouchableOpacity
                key={inng.id}
                style={[
                  styles.inningsSelectBtn,
                  isSelected && styles.inningsSelectBtnActive,
                ]}
                onPress={() => setSelectedInningsIndex(idx)}
              >
                <Text
                  style={[
                    styles.inningsSelectText,
                    isSelected && styles.inningsSelectTextActive,
                  ]}
                >
                  {team.shortName} {innTag} ({inng.totalRuns}/{inng.totalWickets})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Innings Banner */}
        <View style={styles.inningsBanner}>
          <View style={styles.bannerTop}>
            <Text style={styles.teamTitle}>{batTeam.name}</Text>
            <Text style={styles.bannerScore}>
              {inn.totalRuns}
              <Text style={styles.bannerWickets}>/{inn.totalWickets}</Text>
            </Text>
          </View>
          <View style={styles.bannerMeta}>
            <Text style={styles.bannerMetaText}>
              Overs: {oversStr} / {inn.totalOvers} • CRR: {crr}
            </Text>
            {inn.targetRuns && (
              <Text style={styles.targetBadge}>Target: {inn.targetRuns}</Text>
            )}
          </View>
        </View>

        {/* 1. Batting Scorecard */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>BATTING SCORECARD</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, { flex: 2.2, textAlign: 'left' }]}>BATTER</Text>
            <Text style={styles.th}>R</Text>
            <Text style={styles.th}>B</Text>
            <Text style={styles.th}>4s</Text>
            <Text style={styles.th}>6s</Text>
            <Text style={styles.th}>SR</Text>
          </View>

          {Object.values(inn.batters)
            .sort((a, b) => a.battingOrder - b.battingOrder)
            .map((b) => (
              <View key={b.playerId} style={styles.tableRow}>
                <View style={{ flex: 2.2 }}>
                  <Text style={styles.batterName}>{b.name}</Text>
                  <Text style={styles.dismissalDesc}>
                    {b.isOut ? b.dismissal || 'out' : 'not out'}
                  </Text>
                </View>
                <Text style={[styles.td, styles.highlightCell]}>{b.runs}</Text>
                <Text style={styles.td}>{b.balls}</Text>
                <Text style={styles.td}>{b.fours}</Text>
                <Text style={styles.td}>{b.sixes}</Text>
                <Text style={styles.td}>{b.strikeRate}</Text>
              </View>
            ))}

          {/* Extras Row */}
          <View style={styles.extrasSection}>
            <Text style={styles.extrasTitle}>Extras</Text>
            <Text style={styles.extrasBreakdown}>
              {inn.extras.total} (b {inn.extras.byes}, lb {inn.extras.legByes}, w{' '}
              {inn.extras.wides}, nb {inn.extras.noBalls}
              {inn.extras.penalties > 0 ? `, p ${inn.extras.penalties}` : ''})
            </Text>
          </View>
        </View>

        {/* 2. Bowling Scorecard */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>BOWLING FIGURES</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, { flex: 2.2, textAlign: 'left' }]}>BOWLER</Text>
            <Text style={styles.th}>O</Text>
            <Text style={styles.th}>M</Text>
            <Text style={styles.th}>R</Text>
            <Text style={styles.th}>W</Text>
            <Text style={styles.th}>ECON</Text>
          </View>

          {Object.values(inn.bowlers).map((bw) => (
            <View key={bw.playerId} style={styles.tableRow}>
              <Text style={[styles.bowlerName, { flex: 2.2 }]}>{bw.name}</Text>
              <Text style={styles.td}>{bw.overs}</Text>
              <Text style={styles.td}>{bw.maidens}</Text>
              <Text style={styles.td}>{bw.runsConceded}</Text>
              <Text style={[styles.td, styles.wicketCell]}>{bw.wickets}</Text>
              <Text style={styles.td}>{bw.economy}</Text>
            </View>
          ))}
        </View>

        {/* 3. Fall of Wickets */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>FALL OF WICKETS</Text>
          {inn.fallOfWickets.length === 0 ? (
            <Text style={styles.emptyCardText}>No wickets fell in this innings.</Text>
          ) : (
            <View style={styles.fowGrid}>
              {inn.fallOfWickets.map((fow) => (
                <View key={fow.wicketNumber} style={styles.fowCard}>
                  <Text style={styles.fowScore}>
                    {fow.score}/{fow.wicketNumber}
                  </Text>
                  <Text style={styles.fowBatterName} numberOfLines={1}>
                    {fow.playerOutName}
                  </Text>
                  <Text style={styles.fowOver}>{fow.over} ov</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* 4. Partnerships */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>PARTNERSHIPS</Text>
          {inn.currentPartnership && (
            <View style={styles.partnershipItem}>
              <View style={styles.partHeader}>
                <Text style={styles.partTag}>CURRENT PARTNERSHIP</Text>
                <Text style={styles.partRunsTotal}>
                  {inn.currentPartnership.totalRuns} runs ({inn.currentPartnership.balls}b)
                </Text>
              </View>
              <View style={styles.partBattersRow}>
                <Text style={styles.partBatter}>
                  {inn.currentPartnership.batter1Name}: {inn.currentPartnership.batter1Runs}
                </Text>
                <Text style={styles.partBatter}>
                  {inn.currentPartnership.batter2Name}: {inn.currentPartnership.batter2Runs}
                </Text>
              </View>
            </View>
          )}

          {inn.completedPartnerships.map((cp, idx) => (
            <View key={idx} style={styles.partnershipItem}>
              <View style={styles.partHeader}>
                <Text style={styles.partTag}>WICKET {idx + 1}</Text>
                <Text style={styles.partRunsTotal}>
                  {cp.totalRuns} runs ({cp.balls}b)
                </Text>
              </View>
              <View style={styles.partBattersRow}>
                <Text style={styles.partBatter}>
                  {cp.batter1Name}: {cp.batter1Runs}
                </Text>
                <Text style={styles.partBatter}>
                  {cp.batter2Name}: {cp.batter2Runs}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* 5. Playing XI & Bench */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>PLAYING XI</Text>
          <View style={styles.squadCol}>
            <Text style={styles.squadTeamHeader}>{batTeam.name} Playing XI</Text>
            {batTeam.players?.slice(0, 11).map((p, i) => (
              <Text key={p.id} style={styles.squadPlayer}>
                {i + 1}. {p.name} {p.isCaptain ? '(c)' : ''} {p.isWicketKeeper ? '(wk)' : ''} — {p.role}
              </Text>
            ))}
          </View>
        </View>

        {/* 6. Export & Share Toolbar */}
        <View style={styles.card}>
          <Text style={[styles.cardHeaderTitle, { color: theme.primary }]}>
            EXPORT & SHARE SCORECARD
          </Text>
          <View style={styles.exportActionsRow}>
            <TouchableOpacity
              style={[styles.exportBtn, { backgroundColor: theme.primary }]}
              onPress={handlePrintPDF}
            >
              <Text style={[styles.exportBtnText, { color: theme.textInverse }]}>
                📄 Print / PDF
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.exportBtn,
                { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.cardBorder },
              ]}
              onPress={handleCopySummary}
            >
              <Text style={[styles.exportBtnText, { color: theme.textPrimary }]}>
                📋 Copy Text
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.exportBtn,
                { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.cardBorder },
              ]}
              onPress={handleExportJSON}
            >
              <Text style={[styles.exportBtnText, { color: theme.secondary }]}>
                📦 JSON
              </Text>
            </TouchableOpacity>
          </View>
        </View>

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
  inningsSelectorRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    gap: 8,
  },
  inningsSelectBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  inningsSelectBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  inningsSelectText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  inningsSelectTextActive: {
    color: COLORS.textInverse,
    fontWeight: '900',
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  inningsBanner: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  bannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teamTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  bannerScore: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  bannerWickets: {
    color: COLORS.primary,
  },
  bannerMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  bannerMetaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  targetBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.fourYellow,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  cardHeaderTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  th: {
    flex: 1,
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textTertiary,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  batterName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  dismissalDesc: {
    fontSize: 11,
    color: COLORS.textTertiary,
  },
  bowlerName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  td: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
  highlightCell: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  wicketCell: {
    color: COLORS.wicketRed,
    fontWeight: '800',
  },
  extrasSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginTop: 4,
  },
  extrasTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  extrasBreakdown: {
    fontSize: 12,
    color: COLORS.textTertiary,
  },
  emptyCardText: {
    fontSize: 12,
    color: COLORS.textTertiary,
    fontStyle: 'italic',
  },
  fowGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fowCard: {
    backgroundColor: COLORS.surface,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    minWidth: '30%',
  },
  fowScore: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primary,
  },
  fowBatterName: {
    fontSize: 11,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  fowOver: {
    fontSize: 10,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  partnershipItem: {
    backgroundColor: COLORS.surface,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  partHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  partTag: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textTertiary,
  },
  partRunsTotal: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  partBattersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  partBatter: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  squadCol: {
    gap: 4,
  },
  squadTeamHeader: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  squadPlayer: {
    fontSize: 12,
    color: COLORS.textSecondary,
    paddingVertical: 2,
  },
  exportActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  exportBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: '900',
  },
});
