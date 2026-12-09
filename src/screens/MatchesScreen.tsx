import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  RefreshControl,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, SPACING, RADIUS, SHADOWS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Header } from '../components/Header';
import { MatchCard } from '../components/MatchCard';
import { Match, MatchFormat } from '../types';
import { DatabaseService } from '../database/database';
import { ExportService } from '../services/exportService';
import { confirmAction, showMessage } from '../utils/alerts';

interface MatchesScreenProps {
  onNewMatch: () => void;
  onOpenMatch: (matchId: string) => void;
  refreshTrigger?: number;
}

export const MatchesScreen: React.FC<MatchesScreenProps> = ({
  onNewMatch,
  onOpenMatch,
  refreshTrigger = 0,
}) => {
  const { colors: theme } = useTheme();
  const styles = React.useMemo(() => createStyles(theme), [theme]);

  const [matches, setMatches] = useState<Match[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'DRAFTS' | 'COMPLETED'>('ALL');
  const [formatFilter, setFormatFilter] = useState<'ALL' | MatchFormat>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // JSON Backup Importer Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');

  const loadMatches = async () => {
    const loaded = await DatabaseService.getAllMatches();
    setMatches(loaded);
  };

  useEffect(() => {
    loadMatches();
  }, [refreshTrigger]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadMatches();
    setRefreshing(false);
  };

  const handleDeleteMatch = (match: Match) => {
    confirmAction(
      'Delete Match',
      `Delete "${match.title}" permanently?`,
      async () => {
        await DatabaseService.deleteMatch(match.id);
        await loadMatches();
      },
      'Delete'
    );
  };

  const handleImportMatch = async () => {
    if (!importJsonText.trim()) {
      showMessage('Empty Input', 'Paste an exported BOUNDARY match JSON payload first.');
      return;
    }
    try {
      const imported = ExportService.importMatchJSON(importJsonText);
      await DatabaseService.saveMatch(imported);
      setShowImportModal(false);
      setImportJsonText('');
      await loadMatches();
      showMessage('Match Imported', `"${imported.title}" restored cleanly to your Arena.`);
    } catch (err: any) {
      showMessage('Import Failed', err.message || 'Invalid BOUNDARY JSON format.');
    }
  };

  const counts = {
    ALL: matches.length,
    LIVE: matches.filter((m) => m.status === 'LIVE' || m.status === 'INNINGS_BREAK').length,
    DRAFTS: matches.filter((m) => m.status === 'UPCOMING').length,
    COMPLETED: matches.filter((m) => m.status === 'COMPLETED' || m.status === 'TIED').length,
  };

  const filteredMatches = matches.filter((m) => {
    if (statusFilter === 'LIVE' && m.status !== 'LIVE' && m.status !== 'INNINGS_BREAK') return false;
    if (statusFilter === 'DRAFTS' && m.status !== 'UPCOMING') return false;
    if (statusFilter === 'COMPLETED' && m.status !== 'COMPLETED' && m.status !== 'TIED') return false;
    if (formatFilter !== 'ALL' && m.format !== formatFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        m.team1.name.toLowerCase().includes(q) ||
        m.team2.name.toLowerCase().includes(q) ||
        (m.tournamentName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <View style={styles.container}>
      <Header
        title="ARENA"
        subtitle={`${matches.length} fixtures • ${counts.LIVE} live • ${counts.DRAFTS} drafts`}
        rightAction={{
          icon: 'add-circle-outline',
          onPress: onNewMatch,
        }}
      />

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.primary} />
        }
      >
        {/* Summary Status Tabs */}
        <View style={styles.summaryRow}>
          {(
            [
              { key: 'ALL', label: 'All' },
              { key: 'LIVE', label: 'Live' },
              { key: 'DRAFTS', label: 'Drafts' },
              { key: 'COMPLETED', label: 'Done' },
            ] as const
          ).map((item) => {
            const active = statusFilter === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.summaryCard, active && styles.summaryCardActive]}
                onPress={() => setStatusFilter(item.key)}
              >
                <Text style={[styles.summaryNum, active && { color: theme.textInverse }]}>
                  {counts[item.key]}
                </Text>
                <Text style={[styles.summaryLabel, active && { color: theme.textInverse }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Search + Restore JSON Row */}
        <View style={styles.searchActionRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={theme.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search title, team, tournament..."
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

          <TouchableOpacity
            style={styles.importPillBtn}
            onPress={() => setShowImportModal(true)}
          >
            <Ionicons name="download-outline" size={16} color={theme.primary} />
            <Text style={styles.importPillText}>Import</Text>
          </TouchableOpacity>
        </View>

        {/* Format Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.formatScroll}>
          {(
            [
              { id: 'ALL', label: 'All Formats' },
              { id: 'T20', label: 'T20I' },
              { id: 'ODI', label: 'ODI' },
              { id: 'TEST', label: 'TEST' },
              { id: 'T10', label: 'T10' },
              { id: '100BALL', label: '100-Ball' },
              { id: 'CUSTOM', label: 'Custom' },
            ] as const
          ).map((fmt) => {
            const active = formatFilter === fmt.id;
            return (
              <TouchableOpacity
                key={fmt.id}
                style={[styles.formatPill, active && styles.formatPillActive]}
                onPress={() => setFormatFilter(fmt.id)}
              >
                <Text style={[styles.formatPillText, active && styles.formatPillTextActive]}>
                  {fmt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Matches List */}
        {filteredMatches.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🏟️</Text>
            <Text style={styles.emptyTitle}>No Matching Fixtures</Text>
            <Text style={styles.emptySubtitle}>
              {matches.length === 0
                ? 'Start a new match or import a saved JSON scorecard backup.'
                : 'No matches fit the selected filter. Try switching filters above.'}
            </Text>
            <TouchableOpacity style={[styles.createBtn, SHADOWS.glowLime]} onPress={onNewMatch}>
              <Ionicons name="add-circle" size={18} color={theme.textInverse} />
              <Text style={styles.createBtnText}>CREATE MATCH</Text>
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

        <View style={{ height: 96 }} />
      </ScrollView>

      {/* JSON Match Importer Modal */}
      <Modal
        visible={showImportModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowImportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>IMPORT MATCH BACKUP (JSON)</Text>
            <Text style={styles.modalSub}>
              Paste JSON exported from BOUNDARY to restore a scorecard with full ball history:
            </Text>
            <TextInput
              style={styles.jsonInput}
              multiline
              numberOfLines={6}
              placeholder='{"id": "match_...", "team1": ...}'
              placeholderTextColor={theme.textTertiary}
              value={importJsonText}
              onChangeText={setImportJsonText}
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowImportModal(false)}
              >
                <Text style={styles.modalCancelText}>CANCEL</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleImportMatch}>
                <Text style={styles.modalSaveText}>IMPORT MATCH</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    content: { flex: 1, paddingHorizontal: SPACING.md },
    summaryRow: { flexDirection: 'row', gap: 8, marginTop: SPACING.md },
    summaryCard: {
      flex: 1,
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.md,
      paddingVertical: 10,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    summaryCardActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    summaryNum: { fontSize: 17, fontWeight: '900', color: COLORS.textPrimary },
    summaryLabel: {
      fontSize: 10,
      fontWeight: '800',
      color: COLORS.textTertiary,
      marginTop: 2,
      textTransform: 'uppercase',
    },
    searchActionRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: SPACING.md,
      alignItems: 'center',
    },
    searchBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      height: 44,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      gap: 8,
    },
    searchInput: { flex: 1, color: COLORS.textPrimary, fontSize: 13, fontWeight: '600' },
    importPillBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      height: 44,
      paddingHorizontal: SPACING.md,
      borderRadius: RADIUS.md,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.primary,
    },
    importPillText: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
    formatScroll: { flexDirection: 'row', marginTop: SPACING.sm, marginBottom: SPACING.md },
    formatPill: {
      paddingHorizontal: SPACING.md,
      paddingVertical: 7,
      borderRadius: RADIUS.full,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginRight: 8,
    },
    formatPillActive: { backgroundColor: COLORS.primaryMuted, borderColor: COLORS.primary },
    formatPillText: { fontSize: 11, fontWeight: '800', color: COLORS.textSecondary },
    formatPillTextActive: { color: COLORS.primary },
    emptyCard: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.xl,
      alignItems: 'center',
      marginTop: SPACING.sm,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    emptyEmoji: { fontSize: 40, marginBottom: SPACING.sm },
    emptyTitle: { fontSize: 16, fontWeight: '900', color: COLORS.textPrimary },
    emptySubtitle: {
      fontSize: 12,
      color: COLORS.textSecondary,
      textAlign: 'center',
      marginTop: 6,
      marginBottom: SPACING.md,
      lineHeight: 18,
    },
    createBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: COLORS.primary,
      paddingHorizontal: SPACING.lg,
      height: 44,
      borderRadius: RADIUS.md,
    },
    createBtnText: { fontSize: 12, fontWeight: '900', color: COLORS.textInverse },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.8)',
      justifyContent: 'center',
      padding: SPACING.lg,
    },
    modalCard: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.xl,
      padding: SPACING.lg,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    modalTitle: { fontSize: 16, fontWeight: '900', color: COLORS.primary, letterSpacing: 0.8 },
    modalSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, marginBottom: SPACING.md },
    jsonInput: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      color: COLORS.textPrimary,
      fontSize: 12,
      minHeight: 120,
      textAlignVertical: 'top',
    },
    modalBtnRow: { flexDirection: 'row', gap: 10, marginTop: SPACING.md },
    modalCancelBtn: {
      flex: 1,
      height: 46,
      borderRadius: RADIUS.md,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalCancelText: { fontSize: 12, fontWeight: '800', color: COLORS.textSecondary },
    modalSaveBtn: {
      flex: 1,
      height: 46,
      borderRadius: RADIUS.md,
      backgroundColor: COLORS.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalSaveText: { fontSize: 12, fontWeight: '900', color: COLORS.textInverse },
  });
