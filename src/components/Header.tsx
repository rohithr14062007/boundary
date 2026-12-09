import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SPACING, RADIUS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { SyncStatus } from '../types';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  syncStatus?: SyncStatus;
  rightAction?: {
    icon: keyof typeof Ionicons.glyphMap;
    onPress: () => void;
  };
}

export const Header: React.FC<HeaderProps> = ({
  title = 'BOUNDARY',
  subtitle,
  showBack = false,
  onBack,
  syncStatus = 'LOCAL',
  rightAction,
}) => {
  const { colors: COLORS } = useTheme();
  const getSyncBadge = () => {
    switch (syncStatus) {
      case 'SYNCED':
        return { text: 'Online', color: COLORS.syncGreen, icon: 'cloud-done-outline' as const };
      case 'PENDING':
        return { text: 'Syncing', color: COLORS.syncPending, icon: 'cloud-upload-outline' as const };
      default:
        return { text: 'Offline DB', color: COLORS.syncOffline, icon: 'cloud-offline-outline' as const };
    }
  };

  const sync = getSyncBadge();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: COLORS.background, borderBottomColor: COLORS.cardBorder },
      ]}
    >
      <View style={styles.leftRow}>
        {showBack && onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.logoBadge,
              { backgroundColor: COLORS.primaryMuted, borderColor: COLORS.cardBorderAccent },
            ]}
          >
            <Text style={styles.logoEmoji}>🏏</Text>
          </View>
        )}

        <View style={styles.titleContainer}>
          <View style={styles.titleRow}>
            <Text style={[styles.titleText, { color: COLORS.textPrimary }]}>{title}</Text>
            <View style={[styles.proTag, { backgroundColor: COLORS.primary }]}>
              <Text style={[styles.proTagText, { color: COLORS.textInverse }]}>PRO</Text>
            </View>
          </View>
          {subtitle ? (
            <Text style={[styles.subtitleText, { color: COLORS.textSecondary }]}>{subtitle}</Text>
          ) : (
            <View style={styles.syncRow}>
              <Ionicons name={sync.icon} size={12} color={sync.color} />
              <Text style={[styles.syncText, { color: sync.color }]}>{sync.text}</Text>
            </View>
          )}
        </View>
      </View>

      {rightAction && (
        <TouchableOpacity
          onPress={rightAction.onPress}
          style={[
            styles.rightButton,
            { backgroundColor: COLORS.card, borderColor: COLORS.cardBorder },
          ]}
        >
          <Ionicons name={rightAction.icon} size={22} color={COLORS.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: SPACING.xs,
    marginRight: SPACING.sm,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  logoEmoji: {
    fontSize: 20,
  },
  titleContainer: {
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  proTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  proTagText: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  titleText: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
  subtitleText: {
    fontSize: 12,
    marginTop: 2,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  syncText: {
    fontSize: 11,
    fontWeight: '600',
  },
  rightButton: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
