import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { COLORS, SPACING } from './src/constants/theme';
import { ThemeProvider, useTheme } from './src/constants/ThemeContext';
import { DatabaseService } from './src/database/database';
import { HomeScreen } from './src/screens/HomeScreen';
import { MatchesScreen } from './src/screens/MatchesScreen';
import { NewMatchScreen } from './src/screens/NewMatchScreen';
import { LiveScoringScreen } from './src/screens/LiveScoringScreen';
import { ScorecardDetailScreen } from './src/screens/ScorecardDetailScreen';
import { TournamentsScreen } from './src/screens/TournamentsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { Match } from './src/types';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';

type Tab = 'HOME' | 'MATCHES' | 'TOURNAMENTS' | 'SETTINGS';
type Screen = 'MAIN_TAB' | 'NEW_MATCH' | 'LIVE_SCORING' | 'SCORECARD_DETAIL';

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

function AppContent() {
  const { colors: theme } = useTheme();
  const [currentTab, setCurrentTab] = useState<Tab>('HOME');
  const [currentScreen, setCurrentScreen] = useState<Screen>('MAIN_TAB');
  const [activeMatch, setActiveMatch] = useState<Match | null>(null);
  const [isDbReady, setIsDbReady] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    async function setup() {
      await DatabaseService.init();
      setIsDbReady(true);
    }
    setup();
  }, []);

  const handleOpenMatch = async (matchId: string) => {
    const loaded = await DatabaseService.getMatch(matchId);
    if (loaded) {
      if (loaded.status === 'UPCOMING') {
        const started: Match = {
          ...loaded,
          status: 'LIVE',
          updatedAt: new Date().toISOString(),
        };
        await DatabaseService.saveMatch(started);
        setActiveMatch(started);
      } else {
        setActiveMatch(loaded);
      }
      setCurrentScreen('LIVE_SCORING');
    }
  };

  const handleReturnToTabs = () => {
    setRefreshTrigger((n) => n + 1);
    setCurrentScreen('MAIN_TAB');
  };

  const handleMatchCreated = (newMatch: Match) => {
    setActiveMatch(newMatch);
    setCurrentScreen('LIVE_SCORING');
  };

  const handleOpenDetailedScorecard = (match: Match) => {
    setActiveMatch(match);
    setCurrentScreen('SCORECARD_DETAIL');
  };

  if (!isDbReady) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <Text style={styles.loadingEmoji}>🏏</Text>
        <Text style={[styles.loadingTitle, { color: theme.primary }]}>BOUNDARY</Text>
        <Text style={[styles.loadingSub, { color: theme.textSecondary }]}>
          Starting Cricket Scoring Engine...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: Platform.OS === 'web' ? theme.outerBackdrop : theme.background },
      ]}
    >
      <ExpoStatusBar style={theme.isLight ? 'dark' : 'light'} backgroundColor={theme.background} />
      <View
        style={[
          styles.webShellBackdrop,
          { backgroundColor: Platform.OS === 'web' ? theme.outerBackdrop : theme.background },
        ]}
      >
        <View
          style={[
            styles.container,
            { backgroundColor: theme.background, borderColor: theme.cardBorder },
          ]}
        >
        {/* Render Current Screen */}
        {currentScreen === 'NEW_MATCH' && (
          <NewMatchScreen
            onBack={handleReturnToTabs}
            onMatchCreated={handleMatchCreated}
          />
        )}

        {currentScreen === 'LIVE_SCORING' && activeMatch && (
          <LiveScoringScreen
            match={activeMatch}
            onBack={handleReturnToTabs}
            onOpenDetailedScorecard={handleOpenDetailedScorecard}
          />
        )}

        {currentScreen === 'SCORECARD_DETAIL' && activeMatch && (
          <ScorecardDetailScreen
            match={activeMatch}
            onBack={() => setCurrentScreen('LIVE_SCORING')}
          />
        )}

        {currentScreen === 'MAIN_TAB' && (
          <View style={styles.tabContent}>
            {currentTab === 'HOME' && (
              <HomeScreen
                refreshTrigger={refreshTrigger}
                onNewMatch={() => setCurrentScreen('NEW_MATCH')}
                onQuickMatchStarted={handleMatchCreated}
                onOpenMatch={handleOpenMatch}
                onOpenTournament={() => setCurrentTab('TOURNAMENTS')}
                onOpenSettings={() => setCurrentTab('SETTINGS')}
              />
            )}

            {currentTab === 'MATCHES' && (
              <MatchesScreen
                refreshTrigger={refreshTrigger}
                onNewMatch={() => setCurrentScreen('NEW_MATCH')}
                onOpenMatch={handleOpenMatch}
              />
            )}

            {currentTab === 'TOURNAMENTS' && (
              <TournamentsScreen
                refreshTrigger={refreshTrigger}
                onOpenMatch={handleOpenMatch}
              />
            )}

            {currentTab === 'SETTINGS' && (
              <SettingsScreen
                onBack={() => setCurrentTab('HOME')}
                onDataReset={() => {
                  setRefreshTrigger((n) => n + 1);
                  setCurrentTab('HOME');
                }}
              />
            )}
          </View>
        )}

        {/* Floating Glass Broadcast Dock */}
        {currentScreen === 'MAIN_TAB' && (
          <View style={styles.dockWrapper} pointerEvents="box-none">
            <View
              style={[
                styles.bottomDock,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              {(
                [
                  { id: 'HOME' as Tab, label: 'Hub', activeIcon: 'planet', icon: 'planet-outline' },
                  { id: 'MATCHES' as Tab, label: 'Arena', activeIcon: 'baseball', icon: 'baseball-outline' },
                  { id: 'TOURNAMENTS' as Tab, label: 'Pulse', activeIcon: 'stats-chart', icon: 'stats-chart-outline' },
                  { id: 'SETTINGS' as Tab, label: 'Studio', activeIcon: 'color-palette', icon: 'color-palette-outline' },
                ] as const
              ).map((tab) => {
                const isActive = currentTab === tab.id;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    style={[
                      styles.dockItem,
                      isActive && { backgroundColor: theme.primaryMuted },
                    ]}
                    onPress={() => setCurrentTab(tab.id)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={(isActive ? tab.activeIcon : tab.icon) as any}
                      size={19}
                      color={isActive ? theme.primary : theme.textTertiary}
                    />
                    <Text
                      style={[
                        styles.navText,
                        { color: isActive ? theme.primary : theme.textTertiary },
                        isActive && { fontWeight: '900' },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#060911' : COLORS.background,
  },
  webShellBackdrop: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Platform.OS === 'web' ? '#060911' : COLORS.background,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 500 : undefined,
    backgroundColor: COLORS.background,
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: COLORS.cardBorder,
  },
  tabContent: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingEmoji: {
    fontSize: 54,
    marginBottom: SPACING.sm,
  },
  loadingTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 2,
  },
  loadingSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  dockWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 12,
    paddingHorizontal: SPACING.md,
  },
  bottomDock: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 7,
    paddingHorizontal: 8,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  dockItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 16,
    gap: 2,
  },
  navText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textTertiary,
  },
  navTextActive: {
    color: COLORS.primary,
    fontWeight: '900',
  },
});
