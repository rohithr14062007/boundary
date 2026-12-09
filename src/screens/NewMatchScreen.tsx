import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { ThemeColors, SPACING, RADIUS, SHADOWS, TEAM_PRESET_COLORS, TEAM_EMOJIS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Header } from '../components/Header';
import { MatchFormat, TossDecision, Team, Player, Match, InningsState } from '../types';
import { DatabaseService } from '../database/database';
import { showMessage } from '../utils/alerts';
import { Ionicons } from '@expo/vector-icons';

interface NewMatchScreenProps {
  onBack: () => void;
  onMatchCreated: (match: Match) => void;
}

export const NewMatchScreen: React.FC<NewMatchScreenProps> = ({
  onBack,
  onMatchCreated,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = React.useMemo(() => createStyles(COLORS), [COLORS]);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Match Title & Overs
  const [matchTitle, setMatchTitle] = useState('Match 1');
  const [tournamentName, setTournamentName] = useState('Friendly Series');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [oversInput, setOversInput] = useState('20');
  const [maxBowlerOvers, setMaxBowlerOvers] = useState('4');
  const [wideRuns, setWideRuns] = useState('1');
  const [noBallRuns, setNoBallRuns] = useState('1');
  const [freeHit, setFreeHit] = useState(true);

  // Saved Custom Teams from SQLite
  const [savedTeams, setSavedTeams] = useState<Team[]>([]);

  // Team 1 Setup
  const [team1Name, setTeam1Name] = useState('Team Alpha');
  const [team1Short, setTeam1Short] = useState('ALP');
  const [team1Color, setTeam1Color] = useState(TEAM_PRESET_COLORS[0]); // Lime
  const [team1Emoji, setTeam1Emoji] = useState('⚡');
  const [team1Players, setTeam1Players] = useState<string[]>([
    'Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5',
    'Player 6', 'Player 7', 'Player 8', 'Player 9', 'Player 10', 'Player 11',
  ]);
  const [newPlayer1Name, setNewPlayer1Name] = useState('');

  // Team 2 Setup
  const [team2Name, setTeam2Name] = useState('Team Bravo');
  const [team2Short, setTeam2Short] = useState('BRV');
  const [team2Color, setTeam2Color] = useState(TEAM_PRESET_COLORS[1]); // Sky Blue
  const [team2Emoji, setTeam2Emoji] = useState('🔥');
  const [team2Players, setTeam2Players] = useState<string[]>([
    'Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5',
    'Player 6', 'Player 7', 'Player 8', 'Player 9', 'Player 10', 'Player 11',
  ]);
  const [newPlayer2Name, setNewPlayer2Name] = useState('');

  // Active Team Tab for Squad Configuration
  const [activeTeamTab, setActiveTeamTab] = useState<1 | 2>(1);

  // Toss & Openers
  const [tossWinner, setTossWinner] = useState<1 | 2>(1);
  const [tossDecision, setTossDecision] = useState<TossDecision>('BAT');
  const [openingStrikerIdx, setOpeningStrikerIdx] = useState(0);
  const [openingNonStrikerIdx, setOpeningNonStrikerIdx] = useState(1);
  const [openingBowlerIdx, setOpeningBowlerIdx] = useState(10);

  useEffect(() => {
    async function loadCustomTeams() {
      const teams = await DatabaseService.getCustomTeams();
      setSavedTeams(teams);
    }
    loadCustomTeams();
  }, []);

  useEffect(() => {
    const batLen =
      (tossWinner === 1 && tossDecision === 'BAT') || (tossWinner === 2 && tossDecision === 'BOWL')
        ? team1Players.length
        : team2Players.length;
    const bowlLen =
      (tossWinner === 1 && tossDecision === 'BAT') || (tossWinner === 2 && tossDecision === 'BOWL')
        ? team2Players.length
        : team1Players.length;

    if (openingStrikerIdx >= batLen) setOpeningStrikerIdx(0);
    if (openingNonStrikerIdx >= batLen || openingNonStrikerIdx === openingStrikerIdx) {
      setOpeningNonStrikerIdx(batLen > 1 ? (openingStrikerIdx === 0 ? 1 : 0) : 0);
    }
    if (openingBowlerIdx >= bowlLen) {
      setOpeningBowlerIdx(Math.max(0, bowlLen - 1));
    }
  }, [team1Players.length, team2Players.length, tossWinner, tossDecision, openingStrikerIdx, openingNonStrikerIdx, openingBowlerIdx]);

  const handleFormatSelect = (
    fmt: MatchFormat,
    defaultOvers: number,
    bowlerQuota: number,
    enableFreeHit = true
  ) => {
    setFormat(fmt);
    setOversInput(defaultOvers.toString());
    setMaxBowlerOvers(bowlerQuota.toString());
    setFreeHit(enableFreeHit);
  };

  const handleAddPlayer = (teamNum: 1 | 2) => {
    if (teamNum === 1) {
      if (!newPlayer1Name.trim()) return;
      setTeam1Players([...team1Players, newPlayer1Name.trim()]);
      setNewPlayer1Name('');
    } else {
      if (!newPlayer2Name.trim()) return;
      setTeam2Players([...team2Players, newPlayer2Name.trim()]);
      setNewPlayer2Name('');
    }
  };

  const handleRemovePlayer = (teamNum: 1 | 2, index: number) => {
    if (teamNum === 1) {
      if (team1Players.length <= 2) {
        showMessage('Minimum Players', 'A team must have at least 2 players.');
        return;
      }
      setTeam1Players(team1Players.filter((_, i) => i !== index));
    } else {
      if (team2Players.length <= 2) {
        showMessage('Minimum Players', 'A team must have at least 2 players.');
        return;
      }
      setTeam2Players(team2Players.filter((_, i) => i !== index));
    }
  };

  const generateDefaultSquad = (teamNum: 1 | 2, baseName: string) => {
    const list: string[] = [];
    for (let i = 1; i <= 11; i++) {
      list.push(`${baseName} ${i}`);
    }
    if (teamNum === 1) setTeam1Players(list);
    else setTeam2Players(list);
  };

  const applySavedTeam = (teamNum: 1 | 2, team: Team) => {
    if (teamNum === 1) {
      setTeam1Name(team.name);
      setTeam1Short(team.shortName);
      setTeam1Color(team.color);
      setTeam1Emoji(team.logoEmoji || '🏏');
      if (team.players && team.players.length > 0) {
        setTeam1Players(team.players.map((p) => p.name));
      }
    } else {
      setTeam2Name(team.name);
      setTeam2Short(team.shortName);
      setTeam2Color(team.color);
      setTeam2Emoji(team.logoEmoji || '🏏');
      if (team.players && team.players.length > 0) {
        setTeam2Players(team.players.map((p) => p.name));
      }
    }
  };

  const createAndSaveMatch = async (initialStatus: 'LIVE' | 'UPCOMING') => {
    const oversNum = parseInt(oversInput, 10) || (format === 'TEST' ? 450 : 20);
    const maxBowler =
      format === 'TEST'
        ? 999
        : parseInt(maxBowlerOvers, 10) || Math.max(1, Math.ceil(oversNum / 5));
    const bpo = format === '100BALL' ? 5 : 6;

    const team1Id = `team_${Date.now()}_1`;
    const team2Id = `team_${Date.now()}_2`;

    const t1Players: Player[] = team1Players.map((name, i) => ({
      id: `${team1Id}_p${i + 1}`,
      name,
      shortName: name,
      role: i < 5 ? 'BATTER' : i === 5 ? 'ALL_ROUNDER' : i === 6 ? 'WICKET_KEEPER' : 'BOWLER',
      isCaptain: i === 0,
      isWicketKeeper: i === 6,
    }));

    const t2Players: Player[] = team2Players.map((name, i) => ({
      id: `${team2Id}_p${i + 1}`,
      name,
      shortName: name,
      role: i < 5 ? 'BATTER' : i === 5 ? 'ALL_ROUNDER' : i === 6 ? 'WICKET_KEEPER' : 'BOWLER',
      isCaptain: i === 0,
      isWicketKeeper: i === 6,
    }));

    const t1: Team = {
      id: team1Id,
      name: team1Name.trim() || 'Team 1',
      shortName: team1Short.trim() || team1Name.substring(0, 3).toUpperCase(),
      color: team1Color,
      logoEmoji: team1Emoji,
      players: t1Players,
      createdAt: new Date().toISOString(),
    };

    const t2: Team = {
      id: team2Id,
      name: team2Name.trim() || 'Team 2',
      shortName: team2Short.trim() || team2Name.substring(0, 3).toUpperCase(),
      color: team2Color,
      logoEmoji: team2Emoji,
      players: t2Players,
      createdAt: new Date().toISOString(),
    };

    // Save custom teams in SQLite so they can be reused
    await DatabaseService.saveCustomTeam(t1);
    await DatabaseService.saveCustomTeam(t2);

    const tossWinnerId = tossWinner === 1 ? t1.id : t2.id;
    const battingFirstTeam =
      (tossWinner === 1 && tossDecision === 'BAT') || (tossWinner === 2 && tossDecision === 'BOWL')
        ? t1
        : t2;
    const bowlingFirstTeam = battingFirstTeam.id === t1.id ? t2 : t1;

    const openingStriker = battingFirstTeam.players![openingStrikerIdx] || battingFirstTeam.players![0];
    const safeNonStriker =
      battingFirstTeam.players![openingNonStrikerIdx] &&
      battingFirstTeam.players![openingNonStrikerIdx].id !== openingStriker.id
        ? battingFirstTeam.players![openingNonStrikerIdx]
        : battingFirstTeam.players!.find((p) => p.id !== openingStriker.id) || battingFirstTeam.players![1];
    const openingNonStriker = safeNonStriker;
    const openingBowler =
      bowlingFirstTeam.players![openingBowlerIdx] ||
      bowlingFirstTeam.players![bowlingFirstTeam.players!.length - 1];

    const matchId = `match_${Date.now()}`;
    const initialInnings: InningsState = {
      id: `inn_${Date.now()}_1`,
      matchId,
      inningsNumber: 1,
      battingTeamId: battingFirstTeam.id,
      bowlingTeamId: bowlingFirstTeam.id,
      totalRuns: 0,
      totalWickets: 0,
      legalBalls: 0,
      totalOvers: oversNum,
      maxWickets: Math.max(1, battingFirstTeam.players!.length - 1),
      isFreeHit: false,
      isCompleted: false,
      currentStrikerId: openingStriker.id,
      currentNonStrikerId: openingNonStriker.id,
      currentBowlerId: openingBowler.id,
      batters: {
        [openingStriker.id]: {
          playerId: openingStriker.id,
          name: openingStriker.name,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isOut: false,
          battingOrder: 1,
        },
        [openingNonStriker.id]: {
          playerId: openingNonStriker.id,
          name: openingNonStriker.name,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isOut: false,
          battingOrder: 2,
        },
      },
      bowlers: {
        [openingBowler.id]: {
          playerId: openingBowler.id,
          name: openingBowler.name,
          overs: 0,
          ballsBowled: 0,
          maidens: 0,
          runsConceded: 0,
          wickets: 0,
          economy: 0,
          wides: 0,
          noBalls: 0,
          dots: 0,
        },
      },
      extras: {
        wides: 0,
        noBalls: 0,
        byes: 0,
        legByes: 0,
        penalties: 0,
        total: 0,
      },
      fallOfWickets: [],
      deliveries: [],
      completedPartnerships: [],
      currentPartnership: {
        batter1Id: openingStriker.id,
        batter1Name: openingStriker.name,
        batter1Runs: 0,
        batter2Id: openingNonStriker.id,
        batter2Name: openingNonStriker.name,
        batter2Runs: 0,
        totalRuns: 0,
        balls: 0,
        isCurrent: true,
      },
    };

    const match: Match = {
      id: matchId,
      title: matchTitle.trim() || `${t1.shortName} vs ${t2.shortName}`,
      tournamentName: tournamentName.trim(),
      format,
      totalOvers: oversNum,
      rules: {
        wideRuns: parseInt(wideRuns, 10) || 1,
        noBallRuns: parseInt(noBallRuns, 10) || 1,
        freeHitOnNoBall: format === 'TEST' ? false : freeHit,
        maxOversPerBowler: maxBowler,
        ballsPerOver: bpo,
      },
      team1: t1,
      team2: t2,
      playingXI1: t1.players!.map((p) => p.id),
      playingXI2: t2.players!.map((p) => p.id),
      bench1: [],
      bench2: [],
      tossWinnerTeamId: tossWinnerId,
      tossDecision,
      status: initialStatus,
      currentInningsIndex: 0,
      innings: [initialInnings],
      syncStatus: 'LOCAL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await DatabaseService.saveMatch(match);
    if (initialStatus === 'UPCOMING') {
      showMessage(
        'Match Draft Saved',
        `${match.title} has been saved to Upcoming Matches. Resume it anytime!`
      );
      onBack();
    } else {
      onMatchCreated(match);
    }
  };

  const battingTeamPreview =
    (tossWinner === 1 && tossDecision === 'BAT') || (tossWinner === 2 && tossDecision === 'BOWL')
      ? { name: team1Name, players: team1Players }
      : { name: team2Name, players: team2Players };

  const bowlingTeamPreview =
    battingTeamPreview.name === team1Name
      ? { name: team2Name, players: team2Players }
      : { name: team1Name, players: team1Players };

  return (
    <View style={styles.container}>
      <Header title="CUSTOM MATCH SETUP" showBack onBack={onBack} />

      {/* Progress Stepper Ribbon */}
      <View style={styles.stepRibbon}>
        {[
          { num: 1, label: 'Match Rules' },
          { num: 2, label: 'Custom Teams' },
          { num: 3, label: 'Toss & Start' },
        ].map((s) => {
          const isActive = step === s.num;
          const isDone = step > s.num;
          return (
            <TouchableOpacity
              key={s.num}
              style={[styles.stepTab, isActive && styles.stepTabActive]}
              onPress={() => setStep(s.num as any)}
            >
              <View
                style={[
                  styles.stepBadge,
                  isActive && styles.stepBadgeActive,
                  isDone && styles.stepBadgeDone,
                ]}
              >
                <Text style={[styles.stepBadgeText, (isActive || isDone) && styles.stepBadgeTextActive]}>
                  {isDone ? '✓' : s.num}
                </Text>
              </View>
              <Text style={[styles.stepTabLabel, isActive && styles.stepTabLabelActive]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
        {/* STEP 1: MATCH FORMAT & RULES */}
        {step === 1 && (
          <View style={styles.stepBlock}>
            {/* Match Titles */}
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>MATCH INFO</Text>

              <Text style={styles.fieldLabel}>Match Title</Text>
              <TextInput
                style={styles.inputBox}
                value={matchTitle}
                onChangeText={setMatchTitle}
                placeholder="e.g. Sunday Derby, Final, Match 1"
                placeholderTextColor={COLORS.textTertiary}
              />

              <Text style={[styles.fieldLabel, { marginTop: SPACING.md }]}>Tournament / Series</Text>
              <TextInput
                style={styles.inputBox}
                value={tournamentName}
                onChangeText={setTournamentName}
                placeholder="e.g. Club Cup 2026, Gully Premier League"
                placeholderTextColor={COLORS.textTertiary}
              />
            </View>

            {/* Match Formats */}
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>INTERNATIONAL & CUSTOM FORMATS</Text>
              <View style={styles.formatChipsRow}>
                {[
                  { id: 'T20' as MatchFormat, label: 'T20I', sub: '20 ov', overs: 20, bowler: 4, fh: true },
                  { id: 'ODI' as MatchFormat, label: 'ODI', sub: '50 ov', overs: 50, bowler: 10, fh: true },
                  { id: 'TEST' as MatchFormat, label: 'TEST', sub: '4 Inn', overs: 450, bowler: 999, fh: false },
                  { id: 'T10' as MatchFormat, label: 'T10', sub: '10 ov', overs: 10, bowler: 2, fh: true },
                  { id: '100BALL' as MatchFormat, label: '100-BALL', sub: '5b/set', overs: 20, bowler: 4, fh: true },
                  { id: 'CUSTOM' as MatchFormat, label: 'CUSTOM', sub: 'Any ov', overs: 5, bowler: 2, fh: true },
                ].map((f) => {
                  const isSelected = format === f.id;
                  return (
                    <TouchableOpacity
                      key={f.id}
                      style={[styles.formatChip, isSelected && styles.formatChipActive]}
                      onPress={() => handleFormatSelect(f.id, f.overs, f.bowler, f.fh)}
                    >
                      <Text style={[styles.formatChipText, isSelected && styles.formatChipTextActive]}>
                        {f.label}
                      </Text>
                      <Text style={styles.formatChipSub}>{f.sub}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>
                    {format === '100BALL'
                      ? 'Sets (5 Balls Each)'
                      : format === 'TEST'
                      ? 'Max Match Overs (4-Innings)'
                      : 'Overs Per Innings'}
                  </Text>
                  <TextInput
                    style={styles.inputBox}
                    keyboardType="number-pad"
                    value={oversInput}
                    onChangeText={setOversInput}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>
                    {format === '100BALL' ? 'Max Sets / Bowler' : 'Max Per Bowler'}
                  </Text>
                  <TextInput
                    style={styles.inputBox}
                    keyboardType="number-pad"
                    value={format === 'TEST' ? 'UNL' : maxBowlerOvers}
                    editable={format !== 'TEST'}
                    onChangeText={setMaxBowlerOvers}
                  />
                </View>
              </View>
            </View>

            {/* Custom Extras & Free Hit Rules */}
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>EXTRAS & SPECIAL RULES</Text>
              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Runs on Wide</Text>
                  <TextInput
                    style={styles.inputBox}
                    keyboardType="number-pad"
                    value={wideRuns}
                    onChangeText={setWideRuns}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Runs on No-Ball</Text>
                  <TextInput
                    style={styles.inputBox}
                    keyboardType="number-pad"
                    value={noBallRuns}
                    onChangeText={setNoBallRuns}
                  />
                </View>
              </View>

              <TouchableOpacity
                style={styles.toggleRow}
                onPress={() => setFreeHit(!freeHit)}
                activeOpacity={0.8}
              >
                <View style={[styles.toggleBox, freeHit && styles.toggleBoxActive]}>
                  {freeHit && <Ionicons name="checkmark" size={16} color={COLORS.textInverse} />}
                </View>
                <Text style={styles.toggleLabel}>Award Free Hit on No-Balls</Text>
              </TouchableOpacity>
            </View>

            {/* Next Button */}
            <TouchableOpacity
              style={[styles.glowActionBtn, SHADOWS.glowLime]}
              onPress={() => setStep(2)}
              activeOpacity={0.85}
            >
              <Text style={styles.glowActionBtnText}>CONFIGURE CUSTOM TEAMS →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 2: BUILD CUSTOM TEAMS & ROSTERS */}
        {step === 2 && (
          <View style={styles.stepBlock}>
            {/* Quick Saved Teams Selector if any */}
            {savedTeams.length > 0 && (
              <View style={styles.savedTeamsBar}>
                <Text style={styles.savedTeamsTitle}>USE PREVIOUSLY SAVED TEAM:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
                  {savedTeams.map((st) => (
                    <TouchableOpacity
                      key={st.id}
                      style={styles.savedTeamPill}
                      onPress={() => applySavedTeam(activeTeamTab, st)}
                    >
                      <Text style={{ fontSize: 14 }}>{st.logoEmoji}</Text>
                      <Text style={styles.savedTeamPillText}>{st.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Team 1 vs Team 2 Switcher Tabs */}
            <View style={styles.teamSwitchRow}>
              <TouchableOpacity
                style={[styles.teamSwitchBtn, activeTeamTab === 1 && styles.teamSwitchBtnActive]}
                onPress={() => setActiveTeamTab(1)}
              >
                <View style={[styles.teamDot, { backgroundColor: team1Color }]} />
                <Text style={[styles.teamSwitchText, activeTeamTab === 1 && styles.teamSwitchTextActive]}>
                  {team1Emoji} {team1Name}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.teamSwitchBtn, activeTeamTab === 2 && styles.teamSwitchBtnActive]}
                onPress={() => setActiveTeamTab(2)}
              >
                <View style={[styles.teamDot, { backgroundColor: team2Color }]} />
                <Text style={[styles.teamSwitchText, activeTeamTab === 2 && styles.teamSwitchTextActive]}>
                  {team2Emoji} {team2Name}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Team Attributes (Color, Emoji, Name) */}
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>
                {activeTeamTab === 1 ? 'TEAM 1 IDENTITY' : 'TEAM 2 IDENTITY'}
              </Text>

              <View style={styles.rowInputs}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.fieldLabel}>Team Name</Text>
                  <TextInput
                    style={styles.inputBox}
                    value={activeTeamTab === 1 ? team1Name : team2Name}
                    onChangeText={activeTeamTab === 1 ? setTeam1Name : setTeam2Name}
                    placeholder="Enter Custom Team Name"
                    placeholderTextColor={COLORS.textTertiary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Short Code</Text>
                  <TextInput
                    style={styles.inputBox}
                    maxLength={4}
                    value={activeTeamTab === 1 ? team1Short : team2Short}
                    onChangeText={activeTeamTab === 1 ? setTeam1Short : setTeam2Short}
                  />
                </View>
              </View>

              {/* Jersey Color Picker */}
              <Text style={[styles.fieldLabel, { marginTop: SPACING.md }]}>Team Jersey Color</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.paletteRow}>
                {TEAM_PRESET_COLORS.map((c) => {
                  const isSelected = activeTeamTab === 1 ? team1Color === c : team2Color === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[styles.colorCircle, { backgroundColor: c }, isSelected && styles.colorCircleSelected]}
                      onPress={() => (activeTeamTab === 1 ? setTeam1Color(c) : setTeam2Color(c))}
                    />
                  );
                })}
              </ScrollView>

              {/* Team Logo / Badge Picker */}
              <Text style={[styles.fieldLabel, { marginTop: SPACING.md }]}>Team Emblem</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.paletteRow}>
                {TEAM_EMOJIS.map((em) => {
                  const isSelected = activeTeamTab === 1 ? team1Emoji === em : team2Emoji === em;
                  return (
                    <TouchableOpacity
                      key={em}
                      style={[styles.emojiCircle, isSelected && styles.emojiCircleSelected]}
                      onPress={() => (activeTeamTab === 1 ? setTeam1Emoji(em) : setTeam2Emoji(em))}
                    >
                      <Text style={{ fontSize: 20 }}>{em}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Custom Player Roster */}
            <View style={styles.card}>
              <View style={styles.squadHeaderRow}>
                <View>
                  <Text style={styles.sectionHeader}>
                    {activeTeamTab === 1 ? team1Name : team2Name} SQUAD
                  </Text>
                  <Text style={styles.squadSub}>
                    {activeTeamTab === 1 ? team1Players.length : team2Players.length} Players Configured
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.quickGenBtn}
                  onPress={() =>
                    generateDefaultSquad(activeTeamTab, activeTeamTab === 1 ? team1Short : team2Short)
                  }
                >
                  <Text style={styles.quickGenBtnText}>⚡ Fill 11 Slots</Text>
                </TouchableOpacity>
              </View>

              {/* Add Custom Player Input */}
              <View style={styles.addPlayerRow}>
                <TextInput
                  style={[styles.inputBox, { flex: 1 }]}
                  placeholder="Type Player Name..."
                  placeholderTextColor={COLORS.textTertiary}
                  value={activeTeamTab === 1 ? newPlayer1Name : newPlayer2Name}
                  onChangeText={activeTeamTab === 1 ? setNewPlayer1Name : setNewPlayer2Name}
                />
                <TouchableOpacity
                  style={styles.addPlayerBtn}
                  onPress={() => handleAddPlayer(activeTeamTab)}
                >
                  <Text style={styles.addPlayerBtnText}>+ ADD</Text>
                </TouchableOpacity>
              </View>

              {/* Players Inline Editable List */}
              <Text style={[styles.squadSub, { marginBottom: 8 }]}>
                Tap any player name below to rename inline:
              </Text>
              <View style={styles.playersChipContainer}>
                {(activeTeamTab === 1 ? team1Players : team2Players).map((playerName, idx) => (
                  <View key={idx} style={styles.playerItemPill}>
                    <Text style={styles.playerItemNum}>{idx + 1}</Text>
                    <TextInput
                      style={styles.playerInlineInput}
                      value={playerName}
                      onChangeText={(val) => {
                        if (activeTeamTab === 1) {
                          const next = [...team1Players];
                          next[idx] = val;
                          setTeam1Players(next);
                        } else {
                          const next = [...team2Players];
                          next[idx] = val;
                          setTeam2Players(next);
                        }
                      }}
                      placeholder={`Player ${idx + 1}`}
                      placeholderTextColor={COLORS.textTertiary}
                    />
                    <TouchableOpacity
                      onPress={() => handleRemovePlayer(activeTeamTab, idx)}
                      style={styles.playerRemoveBtn}
                    >
                      <Ionicons name="close" size={14} color={COLORS.textTertiary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>

            {/* Navigation Buttons */}
            <View style={styles.dualActionRow}>
              <TouchableOpacity style={styles.secondaryActionBtn} onPress={() => setStep(1)}>
                <Text style={styles.secondaryActionBtnText}>← BACK</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.glowActionBtn, { flex: 2 }, SHADOWS.glowLime]}
                onPress={() => setStep(3)}
              >
                <Text style={styles.glowActionBtnText}>PROCEED TO TOSS →</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* STEP 3: TOSS & OPENING LINEUP */}
        {step === 3 && (
          <View style={styles.stepBlock}>
            {/* Toss Selection */}
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>WHO WON THE TOSS?</Text>
              <View style={styles.rowInputs}>
                <TouchableOpacity
                  style={[styles.tossCard, tossWinner === 1 && styles.tossCardActive]}
                  onPress={() => setTossWinner(1)}
                >
                  <Text style={{ fontSize: 32 }}>{team1Emoji}</Text>
                  <Text style={styles.tossCardName} numberOfLines={1}>{team1Name}</Text>
                  <View style={[styles.teamDot, { backgroundColor: team1Color, marginTop: 4 }]} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.tossCard, tossWinner === 2 && styles.tossCardActive]}
                  onPress={() => setTossWinner(2)}
                >
                  <Text style={{ fontSize: 32 }}>{team2Emoji}</Text>
                  <Text style={styles.tossCardName} numberOfLines={1}>{team2Name}</Text>
                  <View style={[styles.teamDot, { backgroundColor: team2Color, marginTop: 4 }]} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.sectionHeader, { marginTop: SPACING.lg }]}>ELECTED TO</Text>
              <View style={styles.rowInputs}>
                <TouchableOpacity
                  style={[styles.decisionCard, tossDecision === 'BAT' && styles.decisionCardActive]}
                  onPress={() => setTossDecision('BAT')}
                >
                  <Text style={{ fontSize: 24 }}>🏏</Text>
                  <Text style={styles.decisionCardText}>BAT FIRST</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.decisionCard, tossDecision === 'BOWL' && styles.decisionCardActive]}
                  onPress={() => setTossDecision('BOWL')}
                >
                  <Text style={{ fontSize: 24 }}>⚾</Text>
                  <Text style={styles.decisionCardText}>BOWL FIRST</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Opening Batters */}
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>
                OPENING BATTERS ({battingTeamPreview.name})
              </Text>

              <Text style={styles.fieldLabel}>Striker (Facing ball 1):</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.openersScroll}>
                {battingTeamPreview.players.map((name, idx) => {
                  const isSelected = openingStrikerIdx === idx;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[styles.openerPill, isSelected && styles.openerPillActive]}
                      onPress={() => {
                        if (idx === openingNonStrikerIdx) {
                          setOpeningNonStrikerIdx(openingStrikerIdx);
                        }
                        setOpeningStrikerIdx(idx);
                      }}
                    >
                      <Text style={[styles.openerPillText, isSelected && styles.openerPillTextActive]}>
                        {name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={[styles.fieldLabel, { marginTop: SPACING.sm }]}>Non-Striker:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.openersScroll}>
                {battingTeamPreview.players.map((name, idx) => {
                  if (idx === openingStrikerIdx) return null;
                  const isSelected = openingNonStrikerIdx === idx;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.openerPill,
                        isSelected && styles.openerPillActive,
                      ]}
                      onPress={() => setOpeningNonStrikerIdx(idx)}
                    >
                      <Text style={[styles.openerPillText, isSelected && styles.openerPillTextActive]}>
                        {name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Opening Bowler */}
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>
                OPENING BOWLER ({bowlingTeamPreview.name})
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.openersScroll}>
                {bowlingTeamPreview.players.map((name, idx) => {
                  const isSelected = openingBowlerIdx === idx;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[styles.openerPill, isSelected && styles.openerPillActive]}
                      onPress={() => setOpeningBowlerIdx(idx)}
                    >
                      <Text style={[styles.openerPillText, isSelected && styles.openerPillTextActive]}>
                        {name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Start Match & Save Draft Buttons */}
            <View style={styles.dualActionRow}>
              <TouchableOpacity style={styles.secondaryActionBtn} onPress={() => setStep(2)}>
                <Text style={styles.secondaryActionBtnText}>← BACK</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryActionBtn}
                onPress={() => createAndSaveMatch('UPCOMING')}
              >
                <Text style={[styles.secondaryActionBtnText, { color: COLORS.primary }]}>
                  SAVE DRAFT
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.glowActionBtn, SHADOWS.glowLime]}
              onPress={() => createAndSaveMatch('LIVE')}
            >
              <Text style={styles.glowActionBtnText}>START MATCH 🏏</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 60 }} />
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
  stepRibbon: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  stepTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    gap: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  stepTabActive: {
    borderBottomColor: COLORS.primary,
  },
  stepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  stepBadgeActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepBadgeDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  stepBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  stepBadgeTextActive: {
    color: COLORS.textInverse,
    fontWeight: '900',
  },
  stepTabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textTertiary,
  },
  stepTabLabelActive: {
    color: COLORS.textPrimary,
  },
  scrollArea: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  stepBlock: {
    gap: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1.2,
    marginBottom: SPACING.sm,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  inputBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: SPACING.md,
    height: 48,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 12,
    marginTop: SPACING.sm,
  },
  formatChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.sm,
  },
  formatChip: {
    width: '31%',
    minWidth: 90,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  formatChipActive: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  formatChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  formatChipTextActive: {
    color: COLORS.primary,
  },
  formatChipSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    gap: 10,
  },
  toggleBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBoxActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  glowActionBtn: {
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowActionBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textInverse,
    letterSpacing: 1,
  },
  savedTeamsBar: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  savedTeamsTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textTertiary,
    letterSpacing: 1,
  },
  savedTeamPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginRight: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  savedTeamPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  teamSwitchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  teamSwitchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  teamSwitchBtnActive: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.primary,
  },
  teamSwitchText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textTertiary,
  },
  teamSwitchTextActive: {
    color: COLORS.textPrimary,
  },
  teamDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 8,
  },
  colorCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    marginRight: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorCircleSelected: {
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.15 }],
  },
  emojiCircle: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  emojiCircleSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  squadHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  squadSub: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  quickGenBtn: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  quickGenBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  addPlayerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  addPlayerBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlayerBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0B0F19',
  },
  playersChipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  playerItemPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingLeft: 8,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 6,
  },
  playerItemNum: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.primary,
  },
  playerItemName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  playerInlineInput: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    minWidth: 74,
    paddingVertical: 0,
    paddingHorizontal: 2,
  },
  playerRemoveBtn: {
    padding: 2,
  },
  dualActionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: SPACING.sm,
  },
  secondaryActionBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    height: 52,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  secondaryActionBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  tossCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  tossCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  tossCardName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  decisionCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 6,
  },
  decisionCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  decisionCardText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  openersScroll: {
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  openerPill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  openerPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  openerPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  openerPillTextActive: {
    color: COLORS.textInverse,
    fontWeight: '900',
  },
});
