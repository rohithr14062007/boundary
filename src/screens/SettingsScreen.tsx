import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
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
      const matches = await DatabaseService.getAllMatches();
      const backupData = JSON.stringify({ version: '1.0.0', matches }, null, 2);
      showMessage(
        'JSON Backup Generated',
        `Backup contains ${matches.length} matches. Backup size: ${(backupData.length / 1024).toFixed(1)} KB.`
      );
    } catch {
      showMessage('Export Error', 'Failed to generate backup.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Header title="SETTINGS" showBack onBack={onBack} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Broadcast Theme Switcher */}
        <Text style={[styles.sectionTitle, { color: theme.textTertiary }]}>
          APP THEME
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          {(Object.keys(THEMES) as ThemeId[]).map((id, idx) => {
            const preset = THEMES[id];
            const isSelected = themeId === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setThemeId(id)}
                style={[
                  styles.themeRow,
                  idx > 0 && styles.borderTop,
                  isSelected && {
                    backgroundColor: theme.primaryMuted,
                    borderRadius: RADIUS.md,
                    paddingHorizontal: SPACING.sm,
                  },
                ]}
              >
                <View style={styles.themeSwatchRow}>
                  <View
                    style={[
                      styles.themeSwatch,
                      { backgroundColor: preset.colors.primary },
                    ]}
                  />
                  <View
                    style={[
                      styles.themeSwatch,
                      { backgroundColor: preset.colors.gold },
                    ]}
                  />
                  <View style={{ marginLeft: 8 }}>
                    <Text style={[styles.settingLabel, { color: theme.textPrimary }]}>
                      {preset.name}
                    </Text>
                    <Text style={[styles.settingSub, { color: theme.textTertiary }]}>
                      {preset.subtitle}
                    </Text>
                  </View>
                </View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '900',
                    color: isSelected ? theme.primary : theme.textTertiary,
                  }}
                >
                  {isSelected ? 'ACTIVE ✓' : 'SELECT'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Appearance & Scoring Preferences */}
        <Text style={[styles.sectionTitle, { color: theme.textTertiary }]}>
          SCORING PREFERENCES
        </Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View>
              <Text style={styles.settingLabel}>Haptic Feedback</Text>
              <Text style={styles.settingSub}>Vibrate on scoring buttons & wickets</Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
              trackColor={{ false: COLORS.surface, true: COLORS.primary }}
              thumbColor={hapticsEnabled ? COLORS.textInverse : '#94A3B8'}
            />
          </View>

          <View style={[styles.settingRow, styles.borderTop]}>
            <View>
              <Text style={styles.settingLabel}>Sound Effects</Text>
              <Text style={styles.settingSub}>Audio feedback on boundaries & wickets</Text>
            </View>
            <Switch
              value={soundsEnabled}
              onValueChange={setSoundsEnabled}
              trackColor={{ false: COLORS.surface, true: COLORS.primary }}
              thumbColor={soundsEnabled ? COLORS.textInverse : '#94A3B8'}
            />
          </View>

          <View style={[styles.settingRow, styles.borderTop]}>
            <View>
              <Text style={styles.settingLabel}>Auto-Save Every Delivery</Text>
              <Text style={styles.settingSub}>Instantly persist each ball to local SQLite</Text>
            </View>
            <Switch
              value={autoSaveEnabled}
              onValueChange={setAutoSaveEnabled}
              trackColor={{ false: COLORS.surface, true: COLORS.primary }}
              thumbColor={autoSaveEnabled ? COLORS.textInverse : '#94A3B8'}
            />
          </View>
        </View>

        {/* Cloud Sync & Storage */}
        <Text style={styles.sectionTitle}>CLOUD & OFFLINE PERSISTENCE</Text>
        <View style={styles.card}>
          <View style={styles.cloudRow}>
            <View style={styles.cloudInfo}>
              <Text style={styles.settingLabel}>Supabase Cloud Sync</Text>
              <Text style={styles.settingSub}>
                {supabaseConfigured
                  ? 'Connected to Supabase Project'
                  : 'Offline mode active (Local SQLite Database)'}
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
                {supabaseConfigured ? 'CONNECTED' : 'OFFLINE SQLITE'}
              </Text>
            </View>
          </View>

          <View style={[styles.actionRow, styles.borderTop]}>
            <TouchableOpacity style={styles.backupBtn} onPress={handleExportBackup}>
              <Text style={styles.backupBtnText}>📦 EXPORT JSON BACKUP</Text>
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
            Clears local SQLite matches and resets demo tournament data
          </Text>
        </View>

        {/* App Version & About */}
        <Text style={styles.sectionTitle}>ABOUT</Text>
        <View style={styles.card}>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>App Name</Text>
            <Text style={styles.aboutValue}>BOUNDARY Cricket Scorecard</Text>
          </View>
          <View style={[styles.aboutRow, styles.borderTop]}>
            <Text style={styles.aboutLabel}>Version</Text>
            <Text style={styles.aboutValue}>1.0.0 (Production Release)</Text>
          </View>
          <View style={[styles.aboutRow, styles.borderTop]}>
            <Text style={styles.aboutLabel}>Framework</Text>
            <Text style={styles.aboutValue}>React Native • Expo 52 • SQLite</Text>
          </View>
          <View style={[styles.aboutRow, styles.borderTop]}>
            <Text style={styles.aboutLabel}>Engine</Text>
            <Text style={styles.aboutValue}>MCC-Compliant Ball-by-Ball Rule Engine</Text>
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
  content: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textTertiary,
    letterSpacing: 1,
    marginTop: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  themeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  themeSwatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  themeSwatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 4,
  },
  borderTop: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingTop: SPACING.sm,
    marginTop: SPACING.sm,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  settingSub: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 2,
    maxWidth: 240,
  },
  cloudRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cloudInfo: {
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  statusConnected: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusOffline: {
    backgroundColor: COLORS.surface,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '900',
  },
  statusTextConnected: {
    color: COLORS.syncGreen,
  },
  statusTextOffline: {
    color: COLORS.textTertiary,
  },
  actionRow: {
    alignItems: 'center',
  },
  backupBtn: {
    backgroundColor: COLORS.surface,
    paddingVertical: 12,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    width: '100%',
    alignItems: 'center',
  },
  backupBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  dangerBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.wicketRed,
    alignItems: 'center',
  },
  dangerBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.wicketRed,
    letterSpacing: 0.5,
  },
  dangerSubText: {
    fontSize: 10,
    color: COLORS.textTertiary,
    textAlign: 'center',
    marginTop: 6,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  aboutLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  aboutValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
});
