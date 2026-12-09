import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Modal,
  TextInput,
  Platform,
} from 'react-native';
import { ThemeColors, SPACING, RADIUS, THEMES, ThemeId } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Header } from '../components/Header';
import { MatchFormat } from '../types';
import { DatabaseService } from '../database/database';
import { isSupabaseConfigured } from '../services/supabase';
import { confirmAction, showMessage } from '../utils/alerts';

interface SettingsScreenProps {
  onBack: () => void;
  onDataReset: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onBack,
  onDataReset,
}) => {
  const { themeId, colors: theme, setThemeId } = useTheme();
  const COLORS = theme;
  const styles = React.useMemo(() => createStyles(theme), [theme]);

  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [soundsEnabled, setSoundsEnabled] = useState(true);
  const [defaultFormat, setDefaultFormat] = useState<MatchFormat>('T20');
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [backupJsonPreview, setBackupJsonPreview] = useState<string | null>(null);

  const supabaseConfigured = isSupabaseConfigured();

  const handleClearData = () => {
    confirmAction(
      'Reset All Match Data',
      'This will delete all saved offline matches. Are you sure?',
      async () => {
        const matches = await DatabaseService.getAllMatches();
        for (const m of matches) {
          await DatabaseService.deleteMatch(m.id);
        }
        onDataReset();
        showMessage('Success', 'Match database has been reset.');
      },
      'Reset Data'
    );
  };

  const handleExportBackup = async () => {
    try {
      const [matches, tournaments, teams] = await Promise.all([
        DatabaseService.getAllMatches(),
        DatabaseService.getAllTournaments(),
        DatabaseService.getCustomTeams(),
      ]);
      const backupData = JSON.stringify(
        { version: '2.0.0', exportedAt: new Date().toISOString(), matches, tournaments, teams },
        null,
        2
      );
      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
        const blob = new Blob([backupData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `boundary_full_backup_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
      setBackupJsonPreview(backupData);
    } catch {
      showMessage('Export Error', 'Failed to generate backup.');
    }
  };

  return (
    <View style={styles.container}>
      <Header title="STUDIO" subtitle="Themes, Rules Lab & Backups" showBack onBack={onBack} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Visual 2x2 Theme Studio Grid */}
        <Text style={styles.sectionTitle}>BROADCAST THEME STUDIO</Text>
        <View style={styles.themeGrid}>
          {(Object.keys(THEMES) as ThemeId[]).map((id) => {
            const preset = THEMES[id];
            const isSelected = themeId === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setThemeId(id)}
                style={[
                  styles.themeCard,
                  {
                    backgroundColor: preset.colors.card,
                    borderColor: isSelected ? preset.colors.primary : preset.colors.cardBorder,
                  },
                  isSelected && { borderWidth: 2 },
                ]}
              >
                <View style={styles.swatchBar}>
                  <View style={[styles.swatchDot, { backgroundColor: preset.colors.background }]} />
                  <View style={[styles.swatchDot, { backgroundColor: preset.colors.primary }]} />
                  <View style={[styles.swatchDot, { backgroundColor: preset.colors.secondary }]} />
                  <View style={[styles.swatchDot, { backgroundColor: preset.colors.gold }]} />
                </View>
                <Text style={[styles.themeCardName, { color: preset.colors.textPrimary }]}>
                  {preset.name}
                </Text>
                <Text style={[styles.themeCardSub, { color: preset.colors.textTertiary }]}>
                  {preset.subtitle}
                </Text>
                <View
                  style={[
                    styles.themeActivePill,
                    {
                      backgroundColor: isSelected
                        ? preset.colors.primary
                        : preset.colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.themeActivePillText,
                      {
                        color: isSelected
                          ? preset.colors.textInverse
                          : preset.colors.textSecondary,
                      },
                    ]}
                  >
                    {isSelected ? 'ACTIVE ✓' : 'APPLY'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Preferred Match Format */}
        <Text style={styles.sectionTitle}>DEFAULT FORMAT PREFERENCE</Text>
        <View style={styles.card}>
          <View style={styles.formatRow}>
            {(['T20', 'ODI', 'TEST', 'T10', '100BALL', 'CUSTOM'] as MatchFormat[]).map((fmt) => {
              const active = defaultFormat === fmt;
              return (
                <TouchableOpacity
                  key={fmt}
                  style={[styles.fmtPill, active && styles.fmtPillActive]}
                  onPress={() => setDefaultFormat(fmt)}
                >
                  <Text style={[styles.fmtPillText, active && styles.fmtPillTextActive]}>
                    {fmt === '100BALL' ? '100-BALL' : fmt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Scorer Preferences */}
        <Text style={styles.sectionTitle}>SCORING CONSOLE CONTROLS</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Haptic Feedback</Text>
              <Text style={styles.settingSub}>Tactile feedback on scoring actions & wickets</Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
              trackColor={{ false: COLORS.surface, true: COLORS.primary }}
              thumbColor={hapticsEnabled ? COLORS.textInverse : '#94A3B8'}
            />
          </View>

          <View style={[styles.settingRow, styles.borderTop]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Boundary Audio Cues</Text>
              <Text style={styles.settingSub}>Broadcast chimes on 4s, 6s & wickets</Text>
            </View>
            <Switch
              value={soundsEnabled}
              onValueChange={setSoundsEnabled}
              trackColor={{ false: COLORS.surface, true: COLORS.primary }}
              thumbColor={soundsEnabled ? COLORS.textInverse : '#94A3B8'}
            />
          </View>

          <View style={[styles.settingRow, styles.borderTop]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Instant Ball Persistence</Text>
              <Text style={styles.settingSub}>Commit every delivery straight to local DB</Text>
            </View>
            <Switch
              value={autoSaveEnabled}
              onValueChange={setAutoSaveEnabled}
              trackColor={{ false: COLORS.surface, true: COLORS.primary }}
              thumbColor={autoSaveEnabled ? COLORS.textInverse : '#94A3B8'}
            />
          </View>
        </View>

        {/* Cloud Sync & Backups */}
        <Text style={styles.sectionTitle}>STORAGE, BACKUPS & SYNC</Text>
        <View style={styles.card}>
          <View style={styles.cloudRow}>
            <View style={styles.cloudInfo}>
              <Text style={styles.settingLabel}>Supabase Cloud Sync</Text>
              <Text style={styles.settingSub}>
                {supabaseConfigured
                  ? 'Connected to Supabase Project'
                  : 'Offline-first local storage active'}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                supabaseConfigured ? styles.statusConnected : styles.statusOffline,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  supabaseConfigured ? styles.statusTextConnected : styles.statusTextOffline,
                ]}
              >
                {supabaseConfigured ? 'ONLINE' : 'OFFLINE DB'}
              </Text>
            </View>
          </View>

          <View style={[styles.actionRow, styles.borderTop]}>
            <TouchableOpacity style={styles.backupBtn} onPress={handleExportBackup}>
              <Text style={styles.backupBtnText}>📦 EXPORT FULL JSON BACKUP</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Database Management */}
        <Text style={styles.sectionTitle}>DATA MANAGEMENT</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.dangerBtn} onPress={handleClearData}>
            <Text style={styles.dangerBtnText}>RESET MATCH DATABASE</Text>
          </TouchableOpacity>
          <Text style={styles.dangerSubText}>
            Clears saved matches locally while keeping your chosen Studio theme
          </Text>
        </View>

        {/* Engine Metadata */}
        <Text style={styles.sectionTitle}>TELEMETRY ENGINE</Text>
        <View style={styles.card}>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Platform</Text>
            <Text style={styles.aboutValue}>BOUNDARY Broadcast Studio</Text>
          </View>
          <View style={[styles.aboutRow, styles.borderTop]}>
            <Text style={styles.aboutLabel}>Formats</Text>
            <Text style={styles.aboutValue}>T20I • ODI • TEST • T10 • 100-Ball • DLS</Text>
          </View>
          <View style={[styles.aboutRow, styles.borderTop]}>
            <Text style={styles.aboutLabel}>Engine</Text>
            <Text style={styles.aboutValue}>Win-Prob + Ball-by-Ball Rule Engine</Text>
          </View>
        </View>

        <View style={{ height: 96 }} />
      </ScrollView>

      {/* JSON Backup Preview Modal */}
      <Modal
        visible={backupJsonPreview !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setBackupJsonPreview(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>FULL JSON BACKUP READY</Text>
            <Text style={styles.modalSub}>
              Copy or save this JSON to restore matches anytime in the Arena tab:
            </Text>
            <TextInput
              style={styles.backupTextArea}
              multiline
              editable={false}
              value={backupJsonPreview || ''}
            />
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setBackupJsonPreview(null)}
            >
              <Text style={styles.modalCloseBtnText}>CLOSE</Text>
            </TouchableOpacity>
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
    sectionTitle: {
      fontSize: 11,
      fontWeight: '900',
      color: COLORS.textTertiary,
      letterSpacing: 1,
      marginTop: SPACING.lg,
      marginBottom: SPACING.sm,
    },
    themeGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    themeCard: {
      width: '48%',
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      borderWidth: 1,
    },
    swatchBar: { flexDirection: 'row', gap: 6, marginBottom: 8 },
    swatchDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: 'rgba(128,128,128,0.3)' },
    themeCardName: { fontSize: 13, fontWeight: '900' },
    themeCardSub: { fontSize: 10, fontWeight: '600', marginTop: 2, minHeight: 26 },
    themeActivePill: {
      marginTop: 8,
      paddingVertical: 5,
      borderRadius: RADIUS.sm,
      alignItems: 'center',
    },
    themeActivePillText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
    card: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    formatRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    fmtPill: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: RADIUS.md,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    fmtPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    fmtPillText: { fontSize: 11, fontWeight: '800', color: COLORS.textSecondary },
    fmtPillTextActive: { color: COLORS.textInverse, fontWeight: '900' },
    settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
    borderTop: { borderTopWidth: 1, borderTopColor: COLORS.cardBorder, marginTop: 6, paddingTop: 10 },
    settingLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
    settingSub: { fontSize: 11, color: COLORS.textTertiary, marginTop: 2 },
    cloudRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8 },
    cloudInfo: { flex: 1 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
    statusConnected: { backgroundColor: COLORS.primaryMuted },
    statusOffline: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.cardBorder },
    statusText: { fontSize: 10, fontWeight: '900' },
    statusTextConnected: { color: COLORS.syncGreen },
    statusTextOffline: { color: COLORS.textTertiary },
    actionRow: { flexDirection: 'row', paddingTop: 10 },
    backupBtn: {
      flex: 1,
      backgroundColor: COLORS.surface,
      paddingVertical: 12,
      borderRadius: RADIUS.md,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.primary,
    },
    backupBtnText: { fontSize: 12, fontWeight: '900', color: COLORS.primary },
    dangerBtn: {
      backgroundColor: COLORS.wicketRedMuted,
      paddingVertical: 14,
      borderRadius: RADIUS.md,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.wicketRed,
    },
    dangerBtnText: { fontSize: 13, fontWeight: '900', color: COLORS.wicketRed, letterSpacing: 1 },
    dangerSubText: { fontSize: 11, color: COLORS.textTertiary, textAlign: 'center', marginTop: 8 },
    aboutRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
    aboutLabel: { fontSize: 13, color: COLORS.textSecondary },
    aboutValue: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg },
    modalBox: {
      backgroundColor: COLORS.card,
      borderRadius: RADIUS.xl,
      padding: SPACING.lg,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    modalTitle: { fontSize: 15, fontWeight: '900', color: COLORS.primary },
    modalSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, marginBottom: SPACING.sm },
    backupTextArea: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      borderRadius: RADIUS.md,
      padding: SPACING.sm,
      color: COLORS.textPrimary,
      fontSize: 11,
      height: 180,
      textAlignVertical: 'top',
    },
    modalCloseBtn: {
      marginTop: SPACING.md,
      backgroundColor: COLORS.primary,
      height: 44,
      borderRadius: RADIUS.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalCloseBtnText: { fontSize: 13, fontWeight: '900', color: COLORS.textInverse },
  });
