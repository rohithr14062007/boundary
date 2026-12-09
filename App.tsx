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

        {/* Persistent Bottom Navigation Bar */}
        {currentScreen === 'MAIN_TAB' && (
          <View
            style={[
              styles.bottomNav,
              { backgroundColor: theme.card, borderTopColor: theme.cardBorder },
            ]}
          >
            <TouchableOpacity
              style={styles.navItem}
              onPress={() => setCurrentTab('HOME')}
            >
              <Ionicons
                name={currentTab === 'HOME' ? 'home' : 'home-outline'}
                size={22}
                color={currentTab === 'HOME' ? theme.primary : theme.textTertiary}
              />
              <Text
                style={[
                  styles.navText,
                  { color: currentTab === 'HOME' ? theme.primary : theme.textTertiary },
                  currentTab === 'HOME' && { fontWeight: '900' },
                ]}
              >
                Home
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navItem}
              onPress={() => setCurrentTab('MATCHES')}
            >
              <Ionicons
                name={currentTab === 'MATCHES' ? 'baseball' : 'baseball-outline'}
                size={22}
                color={currentTab === 'MATCHES' ? theme.primary : theme.textTertiary}
              />
              <Text
                style={[
                  styles.navText,
                  { color: currentTab === 'MATCHES' ? theme.primary : theme.textTertiary },
                  currentTab === 'MATCHES' && { fontWeight: '900' },
                ]}
              >
                Matches
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navItem}
              onPress={() => setCurrentTab('TOURNAMENTS')}
            >
              <Ionicons
                name={currentTab === 'TOURNAMENTS' ? 'trophy' : 'trophy-outline'}
                size={22}
                color={currentTab === 'TOURNAMENTS' ? theme.primary : theme.textTertiary}
              />
              <Text
                style={[
                  styles.navText,
                  { color: currentTab === 'TOURNAMENTS' ? theme.primary : theme.textTertiary },
                  currentTab === 'TOURNAMENTS' && { fontWeight: '900' },
                ]}
              >
                Tournaments
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navItem}
              onPress={() => setCurrentTab('SETTINGS')}
            >
              <Ionicons
                name={currentTab === 'SETTINGS' ? 'settings' : 'settings-outline'}
                size={22}
                color={currentTab === 'SETTINGS' ? theme.primary : theme.textTertiary}
              />
              <Text
                style={[
                  styles.navText,
                  { color: currentTab === 'SETTINGS' ? theme.primary : theme.textTertiary },
                  currentTab === 'SETTINGS' && { fontWeight: '900' },
                ]}
              >
                Settings
              </Text>
            </TouchableOpacity>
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
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    paddingVertical: 10,
    paddingHorizontal: SPACING.sm,
    justifyContent: 'space-around',
  },
  navItem: {
    alignItems: 'center',
    gap: 3,
    minWidth: 64,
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
