import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { ThemeColors, SPACING, RADIUS } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { Header } from '../components/Header';
import { ScoreBanner } from '../components/ScoreBanner';
import { ScoringKeypad } from '../components/ScoringKeypad';
import { WicketModal } from '../components/WicketModal';
import { ManualScoreModal } from '../components/ManualScoreModal';
import { BowlerChangeModal } from '../components/BowlerChangeModal';
import { InningsBreakModal } from '../components/InningsBreakModal';
import { MatchResultModal } from '../components/MatchResultModal';
import { Match, InningsState, ExtraType, WicketType } from '../types';
import { CricketScoringEngine, BallInput } from '../scoring/scoringEngine';
import { DatabaseService } from '../database/database';
import { ExportService } from '../services/exportService';
import { confirmAction, showMessage } from '../utils/alerts';

interface LiveScoringScreenProps {
  match: Match;
  onBack: () => void;
  onOpenDetailedScorecard: (match: Match) => void;
}

export const LiveScoringScreen: React.FC<LiveScoringScreenProps> = ({
  match: initialMatch,
  onBack,
  onOpenDetailedScorecard,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = React.useMemo(() => createStyles(COLORS), [COLORS]);
  const [match, setMatch] = useState<Match>(initialMatch);
  const [activeTab, setActiveTab] = useState<'SCORING' | 'SCORECARD' | 'OVERS'>('SCORING');

  useEffect(() => {
    setMatch(initialMatch);
  }, [initialMatch.id]);

  // Modals state
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [isMidOverBowlerChange, setIsMidOverBowlerChange] = useState(false);
  const [showInningsBreakModal, setShowInningsBreakModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [pendingExtraType, setPendingExtraType] = useState<ExtraType | null>(null);
  const [showDlsModal, setShowDlsModal] = useState(false);
  const [showEditLastModal, setShowEditLastModal] = useState(false);
  const [dlsTargetInput, setDlsTargetInput] = useState('');
  const [dlsOversInput, setDlsOversInput] = useState('');

  const bpo = match.rules?.ballsPerOver || 6;

  // Completed over tracking for modal
  const [completedOverData, setCompletedOverData] = useState<{
    overNumber: number;
    lastBowlerId: string;
    isMaiden: boolean;
  }>({ overNumber: 0, lastBowlerId: '', isMaiden: false });

  const currentInnings = match.innings[match.currentInningsIndex] || match.innings[0];

  const battingTeam =
    currentInnings.battingTeamId === match.team1.id ? match.team1 : match.team2;
  const bowlingTeam =
    currentInnings.bowlingTeamId === match.team1.id ? match.team1 : match.team2;

  // Active striker & non-striker names
  const striker = currentInnings.batters[currentInnings.currentStrikerId] || {
    name: 'Striker',
  };
  const nonStriker = currentInnings.batters[currentInnings.currentNonStrikerId] || {
    name: 'Non-Striker',
  };

  // Batters eligible to come in next: strictly exclude both active batters at the crease and dismissed batters
  const availableBatters = (battingTeam.players || []).filter(
    (p) =>
      p.id !== currentInnings.currentStrikerId &&
      p.id !== currentInnings.currentNonStrikerId &&
      !currentInnings.batters[p.id]?.isOut
  );

  /**
   * Helper to commit and persist an updated innings state
   */
  const commitInningsUpdate = async (
    nextInnings: InningsState,
    wasLegalBall: boolean
  ) => {
    const prevLegalBalls = currentInnings.legalBalls;
    const newLegalBalls = nextInnings.legalBalls;

    const isOverCompletedNow =
      wasLegalBall &&
      newLegalBalls > prevLegalBalls &&
      newLegalBalls % bpo === 0;

    const updatedInningsList = [...match.innings];
    updatedInningsList[match.currentInningsIndex] = nextInnings;

    let updatedStatus = match.status;
    let winnerId = match.winnerTeamId;
    let winMargin = match.winMargin;
    let winType = match.winType;

    // Check if match completed or innings break (Limited Overs, Super Over & 4-Innings Test)
    if (nextInnings.isCompleted) {
      if (match.format === 'TEST') {
        const teamRuns = (tid: string) =>
          updatedInningsList
            .filter((i) => i.battingTeamId === tid)
            .reduce((sum, i) => sum + i.totalRuns, 0);

        if (match.currentInningsIndex <= 1) {
          updatedStatus = 'INNINGS_BREAK';
          setShowInningsBreakModal(true);
        } else if (match.currentInningsIndex === 2) {
          const bat3Total = teamRuns(nextInnings.battingTeamId);
          const oppTotal = teamRuns(nextInnings.bowlingTeamId);
          if (bat3Total < oppTotal) {
            updatedStatus = 'COMPLETED';
            winnerId = nextInnings.bowlingTeamId;
            const diff = oppTotal - bat3Total;
            winMargin = diff;
            winType = 'INNINGS_AND_RUNS';
            setShowResultModal(true);
          } else {
            updatedStatus = 'INNINGS_BREAK';
            setShowInningsBreakModal(true);
          }
        } else {
          const bat4Total = teamRuns(nextInnings.battingTeamId);
          const bowl4Total = teamRuns(nextInnings.bowlingTeamId);
          if (bat4Total > bowl4Total) {
            updatedStatus = 'COMPLETED';
            winnerId = nextInnings.battingTeamId;
            winMargin = Math.max(0, (nextInnings.maxWickets ?? 10) - nextInnings.totalWickets);
            winType = 'WICKETS';
          } else if (bat4Total < bowl4Total) {
            updatedStatus = 'COMPLETED';
            winnerId = nextInnings.bowlingTeamId;
            winMargin = bowl4Total - bat4Total;
            winType = 'RUNS';
          } else {
            updatedStatus = 'TIED';
            winType = 'TIE';
          }
          setShowResultModal(true);
        }
      } else if (match.currentInningsIndex === 0 || match.currentInningsIndex === 2) {
        // 1st innings (or 1st Super Over innings) complete -> trigger innings break
        updatedStatus = 'INNINGS_BREAK';
        setShowInningsBreakModal(true);
      } else {
        // 2nd innings (or Super Over chase) complete -> match done
        updatedStatus = 'COMPLETED';
        const inn1 = updatedInningsList[match.currentInningsIndex - 1];
        const inn2 = nextInnings;
        const isSuperOverFinish = match.currentInningsIndex >= 3;

        if (inn2.totalRuns >= inn1.totalRuns + 1) {
          winnerId = inn2.battingTeamId;
          winMargin = Math.max(0, (inn2.maxWickets ?? 10) - inn2.totalWickets);
          winType = isSuperOverFinish ? 'SUPER_OVER' : 'WICKETS';
        } else if (inn2.totalRuns === inn1.totalRuns) {
          updatedStatus = 'TIED';
          winType = 'TIE';
        } else {
          winnerId = inn1.battingTeamId;
          winMargin = inn1.totalRuns - inn2.totalRuns;
          winType = isSuperOverFinish ? 'SUPER_OVER' : 'RUNS';
        }
        setShowResultModal(true);
      }
    } else if (isOverCompletedNow) {
      // Over ended, open bowler change modal
      const overNum = Math.floor(newLegalBalls / bpo);
      const isMaiden = nextInnings.bowlers[nextInnings.currentBowlerId]?.maidens >
        (currentInnings.bowlers[currentInnings.currentBowlerId]?.maidens || 0);

      setIsMidOverBowlerChange(false);
      setCompletedOverData({
        overNumber: overNum,
        lastBowlerId: nextInnings.currentBowlerId,
        isMaiden,
      });
      setShowBowlerModal(true);
    }

    const updatedMatch: Match = {
      ...match,
      status: updatedStatus,
      winnerTeamId: winnerId,
      winMargin,
      winType,
      innings: updatedInningsList,
      updatedAt: new Date().toISOString(),
    };

    setMatch(updatedMatch);
    await DatabaseService.saveMatch(updatedMatch);
  };

  /**
   * Primary scoring dispatcher
   */
  const handleScoreRuns = async (runs: number) => {
    try {
      const input: BallInput = {
        runsBatter: runs,
        extraType: 'NONE',
        extraRuns: 0,
        isWicket: false,
      };

      const nextInnings = CricketScoringEngine.processBall(
        currentInnings,
        input,
        match.rules
      );
      await commitInningsUpdate(nextInnings, true);
    } catch (err: any) {
      showMessage('Scoring Error', err.message);
    }
  };

  /**
   * Extras handler — opens quick selector for T20I extra combinations
   */
  const handleExtra = (type: ExtraType) => {
    setPendingExtraType(type);
  };

  const submitExtra = async (runsBatter: number, extraRuns: number) => {
    const type = pendingExtraType;
    setPendingExtraType(null);
    if (!type) return;

    try {
      const input: BallInput = {
        runsBatter,
        extraType: type,
        extraRuns,
        isWicket: false,
      };

      const isLegal = type !== 'WIDE' && type !== 'NO_BALL';
      const nextInnings = CricketScoringEngine.processBall(
        currentInnings,
        input,
        match.rules
      );
      await commitInningsUpdate(nextInnings, isLegal);
    } catch (err: any) {
      showMessage('Scoring Error', err.message);
    }
  };

  /**
   * Wicket confirm from WicketModal (supports Stumped off Wide & Run Out off No-Ball)
   */
  const handleConfirmWicket = async (data: {
    wicketType: WicketType;
    dismissedPlayerId: string;
    assistedPlayerId?: string;
    assistedPlayerName?: string;
    newBatterId: string;
    newBatterName: string;
    runsCompleted?: number;
    extraType?: ExtraType;
  }) => {
    setShowWicketModal(false);
    try {
      const extraType: ExtraType = data.extraType || 'NONE';
      const isLegal = extraType !== 'WIDE' && extraType !== 'NO_BALL';
      const input: BallInput = {
        runsBatter: data.runsCompleted || 0,
        extraType,
        extraRuns: 0,
        isWicket: true,
        wicketType: data.wicketType,
        dismissedPlayerId: data.dismissedPlayerId,
        assistedPlayerId: data.assistedPlayerId,
        assistedPlayerName: data.assistedPlayerName,
        newBatterId: data.newBatterId || undefined,
        newBatterName: data.newBatterName || undefined,
      };

      const nextInnings = CricketScoringEngine.processBall(
        currentInnings,
        input,
        match.rules
      );
      await commitInningsUpdate(nextInnings, isLegal);
    } catch (err: any) {
      showMessage('Wicket Error', err.message);
    }
  };

  /**
   * Swap Striker and Non-Striker manually
   */
  const handleSwapStrike = async () => {
    const updatedInnings: InningsState = {
      ...currentInnings,
      currentStrikerId: currentInnings.currentNonStrikerId,
      currentNonStrikerId: currentInnings.currentStrikerId,
    };
    const updatedInningsList = [...match.innings];
    updatedInningsList[match.currentInningsIndex] = updatedInnings;
    const updatedMatch: Match = {
      ...match,
      innings: updatedInningsList,
      updatedAt: new Date().toISOString(),
    };
    setMatch(updatedMatch);
    await DatabaseService.saveMatch(updatedMatch);
  };

  /**
   * Open Bowler Change mid-over (e.g., injury replacement or scorer fix)
   */
  const handleOpenMidOverBowlerChange = () => {
    setIsMidOverBowlerChange(true);
    setCompletedOverData({
      overNumber: Math.floor(currentInnings.legalBalls / bpo),
      lastBowlerId: currentInnings.currentBowlerId,
      isMaiden: false,
    });
    setShowBowlerModal(true);
  };

  /**
   * Add +5 Penalty Runs (MCC Law 28.3 / Law 41)
   */
  const handlePenaltyRuns = () => {
    confirmAction(
      'Award +5 Penalty Runs',
      'Award 5 Penalty runs to the batting team (e.g., ball struck helmet behind keeper)?',
      async () => {
        try {
          const nextInnings = CricketScoringEngine.processBall(
            currentInnings,
            {
              runsBatter: 0,
              extraType: 'PENALTY',
              extraRuns: 5,
              isWicket: false,
              customCommentary: `${CricketScoringEngine.formatOvers(
                currentInnings.legalBalls,
                bpo
              )}: PENALTY! 5 extra runs awarded to ${battingTeam.shortName}!`,
            },
            match.rules
          );
          await commitInningsUpdate(nextInnings, false);
        } catch (err: any) {
          showMessage('Penalty Error', err.message);
        }
      },
      'Award +5'
    );
  };

  /**
   * End / Declare current innings early
   */
  const handleEndInnings = () => {
    confirmAction(
      match.format === 'TEST' ? 'Declare Innings' : 'End Current Innings',
      `${match.format === 'TEST' ? 'Declare' : 'Close'} ${battingTeam.name}'s innings at ${currentInnings.totalRuns}/${currentInnings.totalWickets}?`,
      async () => {
        const closedInnings: InningsState = {
          ...currentInnings,
          isCompleted: true,
          isDeclared: match.format === 'TEST',
        };
        await commitInningsUpdate(closedInnings, false);
      },
      match.format === 'TEST' ? 'Declare' : 'End Innings'
    );
  };

  /**
   * Call a Test match a Draw
   */
  const handleDrawTestMatch = () => {
    confirmAction(
      'Declare Match Drawn',
      'End this Test match as a Draw?',
      async () => {
        const updatedInningsList = match.innings.map((i, idx) =>
          idx === match.currentInningsIndex ? { ...i, isCompleted: true } : i
        );
        const updatedMatch: Match = {
          ...match,
          status: 'COMPLETED',
          winType: 'DRAW',
          winMargin: undefined,
          innings: updatedInningsList,
          updatedAt: new Date().toISOString(),
        };
        setMatch(updatedMatch);
        await DatabaseService.saveMatch(updatedMatch);
        setShowResultModal(true);
      },
      'End as Draw'
    );
  };

  /**
   * Apply DLS / Rain Revised Target & Overs in 2nd innings chase
   */
  const handleOpenDlsModal = () => {
    setDlsTargetInput(
      (currentInnings.targetRuns ?? (match.innings[0]?.totalRuns || 0) + 1).toString()
    );
    setDlsOversInput(currentInnings.totalOvers.toString());
    setShowDlsModal(true);
  };

  const handleSaveDlsRevision = async () => {
    const newTarget = parseInt(dlsTargetInput, 10);
    const newOvers = parseInt(dlsOversInput, 10);
    if (!newTarget || newTarget < 1 || !newOvers || newOvers < 1) {
      showMessage('Invalid Input', 'Enter valid positive numbers for DLS target and overs.');
      return;
    }
    setShowDlsModal(false);
    const revisedInnings: InningsState = {
      ...currentInnings,
      targetRuns: newTarget,
      totalOvers: newOvers,
      dlsRevised: true,
      isCompleted:
        currentInnings.totalRuns >= newTarget ||
        currentInnings.legalBalls >= newOvers * bpo ||
        currentInnings.totalWickets >= (currentInnings.maxWickets ?? 10),
    };
    await commitInningsUpdate(revisedInnings, false);
  };

  /**
   * Launch ICC T20I Super Over when match ends in a Tie
   */
  const handleStartSuperOver = async () => {
    setShowResultModal(false);
    // Per ICC T20I Super Over rules, the team that batted 2nd in the main match bats 1st in the Super Over
    const prevInn2 = match.innings[1];
    const superBatFirst =
      prevInn2 && prevInn2.battingTeamId === match.team1.id ? match.team1 : match.team2;
    const superBowlFirst =
      superBatFirst.id === match.team1.id ? match.team2 : match.team1;

    const s1 = superBatFirst.players![0];
    const s2 = superBatFirst.players![1];
    const b1 = superBowlFirst.players![superBowlFirst.players!.length - 1];

    const superOverInn: InningsState = {
      id: `inn_${Date.now()}_so1`,
      matchId: match.id,
      inningsNumber: 3,
      battingTeamId: superBatFirst.id,
      bowlingTeamId: superBowlFirst.id,
      totalRuns: 0,
      totalWickets: 0,
      legalBalls: 0,
      totalOvers: 1,
      maxWickets: 2,
      isFreeHit: false,
      isCompleted: false,
      currentStrikerId: s1.id,
      currentNonStrikerId: s2.id,
      currentBowlerId: b1.id,
      batters: {
        [s1.id]: {
          playerId: s1.id,
          name: s1.name,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isOut: false,
          battingOrder: 1,
        },
        [s2.id]: {
          playerId: s2.id,
          name: s2.name,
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
        [b1.id]: {
          playerId: b1.id,
          name: b1.name,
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
      extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 },
      fallOfWickets: [],
      deliveries: [],
      completedPartnerships: [],
      currentPartnership: {
        batter1Id: s1.id,
        batter1Name: s1.name,
        batter1Runs: 0,
        batter2Id: s2.id,
        batter2Name: s2.name,
        batter2Runs: 0,
        totalRuns: 0,
        balls: 0,
        isCurrent: true,
      },
    };

    const nextIndex = match.innings.length;
    const updatedMatch: Match = {
      ...match,
      status: 'LIVE',
      currentInningsIndex: nextIndex,
      innings: [...match.innings, superOverInn],
      updatedAt: new Date().toISOString(),
    };
    setMatch(updatedMatch);
    await DatabaseService.saveMatch(updatedMatch);
  };

  /**
   * Bowler Selection from BowlerChangeModal
   */
  const handleSelectNextBowler = async (bowlerId: string, bowlerName: string) => {
    setShowBowlerModal(false);
    const updatedBowlers = { ...currentInnings.bowlers };
    if (!updatedBowlers[bowlerId]) {
      updatedBowlers[bowlerId] = {
        playerId: bowlerId,
        name: bowlerName,
        overs: 0,
        ballsBowled: 0,
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        economy: 0,
        wides: 0,
        noBalls: 0,
        dots: 0,
      };
    }

    const updatedInnings: InningsState = {
      ...currentInnings,
      currentBowlerId: bowlerId,
      bowlers: updatedBowlers,
    };

    const updatedInningsList = [...match.innings];
    updatedInningsList[match.currentInningsIndex] = updatedInnings;
    const updatedMatch: Match = {
      ...match,
      innings: updatedInningsList,
    };

    setMatch(updatedMatch);
    await DatabaseService.saveMatch(updatedMatch);
  };

  /**
   * Start Next Innings (Limited Overs 2nd Innings, Super Over Chase, or Test 2nd/3rd/4th + Follow-On)
   */
  const handleStartSecondInnings = async (
    strikerId: string,
    nonStrikerId: string,
    openingBowlerId: string,
    enforceFollowOn = false
  ) => {
    setShowInningsBreakModal(false);
    const prevInn = match.innings[match.currentInningsIndex];
    const isSuperOver = match.currentInningsIndex >= 2 && match.format !== 'TEST';

    // Default swaps batting/bowling team; Follow-On keeps the previous batting team batting again!
    const nextBattingTeam = enforceFollowOn
      ? prevInn.battingTeamId === match.team1.id
        ? match.team1
        : match.team2
      : prevInn.bowlingTeamId === match.team1.id
      ? match.team1
      : match.team2;
    const nextBowlingTeam =
      nextBattingTeam.id === match.team1.id ? match.team2 : match.team1;

    let targetRuns: number | undefined = isSuperOver || match.format !== 'TEST' ? prevInn.totalRuns + 1 : undefined;
    if (match.format === 'TEST' && match.innings.length === 3) {
      const bat4Prior = match.innings
        .filter((i) => i.battingTeamId === nextBattingTeam.id)
        .reduce((sum, i) => sum + i.totalRuns, 0);
      const bowl4Total = match.innings
        .filter((i) => i.battingTeamId === nextBowlingTeam.id)
        .reduce((sum, i) => sum + i.totalRuns, 0);
      targetRuns = Math.max(1, bowl4Total - bat4Prior + 1);
    }

    const strikerPlayer = nextBattingTeam.players!.find((p) => p.id === strikerId);
    const nonStrikerPlayer = nextBattingTeam.players!.find((p) => p.id === nonStrikerId);
    const bowlerPlayer = nextBowlingTeam.players!.find((p) => p.id === openingBowlerId);

    const nextInningsNum = (match.innings.length + 1) as 1 | 2 | 3 | 4;
    const secondInnings: InningsState = {
      id: `inn_${Date.now()}_${nextInningsNum}`,
      matchId: match.id,
      inningsNumber: nextInningsNum,
      battingTeamId: nextBattingTeam.id,
      bowlingTeamId: nextBowlingTeam.id,
      totalRuns: 0,
      totalWickets: 0,
      legalBalls: 0,
      totalOvers: isSuperOver ? 1 : match.totalOvers,
      maxWickets: isSuperOver ? 2 : Math.max(1, (nextBattingTeam.players?.length || 11) - 1),
      isFreeHit: false,
      isCompleted: false,
      isFollowOn: enforceFollowOn,
      currentStrikerId: strikerId,
      currentNonStrikerId: nonStrikerId,
      currentBowlerId: openingBowlerId,
      targetRuns,
      batters: {
        [strikerId]: {
          playerId: strikerId,
          name: strikerPlayer ? strikerPlayer.name : 'Striker',
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isOut: false,
          battingOrder: 1,
        },
        [nonStrikerId]: {
          playerId: nonStrikerId,
          name: nonStrikerPlayer ? nonStrikerPlayer.name : 'Non-Striker',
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
        [openingBowlerId]: {
          playerId: openingBowlerId,
          name: bowlerPlayer ? bowlerPlayer.name : 'Bowler',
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
        batter1Id: strikerId,
        batter1Name: strikerPlayer ? strikerPlayer.name : 'Striker',
        batter1Runs: 0,
        batter2Id: nonStrikerId,
        batter2Name: nonStrikerPlayer ? nonStrikerPlayer.name : 'Non-Striker',
        batter2Runs: 0,
        totalRuns: 0,
        balls: 0,
        isCurrent: true,
      },
    };

    const nextIndex = match.innings.length;
    const updatedMatch: Match = {
      ...match,
      status: 'LIVE',
      currentInningsIndex: nextIndex,
      innings: [...match.innings, secondInnings],
      updatedAt: new Date().toISOString(),
    };

    setMatch(updatedMatch);
    await DatabaseService.saveMatch(updatedMatch);
  };

  /**
   * Undo delivery (works on Web and Mobile)
   */
  const handleUndo = () => {
    if (currentInnings.deliveries.length === 0) return;

    confirmAction(
      'Undo Last Delivery',
      'Are you sure you want to revert the last delivery?',
      async () => {
        const restored = CricketScoringEngine.undoLastDelivery(
          currentInnings,
          match.rules
        );

        const updatedInningsList = [...match.innings];
        updatedInningsList[match.currentInningsIndex] = restored;

        const updatedMatch: Match = {
          ...match,
          status: 'LIVE',
          winnerTeamId: undefined,
          winMargin: undefined,
          winType: undefined,
          innings: updatedInningsList,
          updatedAt: new Date().toISOString(),
        };

        setMatch(updatedMatch);
        await DatabaseService.saveMatch(updatedMatch);
      },
      'Undo'
    );
  };

  /**
   * Save manual corrections
   */
  const handleSaveManual = async (updatedInnings: InningsState) => {
    setShowManualModal(false);
    const updatedInningsList = [...match.innings];
    updatedInningsList[match.currentInningsIndex] = updatedInnings;

    const updatedMatch: Match = {
      ...match,
      innings: updatedInningsList,
      updatedAt: new Date().toISOString(),
    };

    setMatch(updatedMatch);
    await DatabaseService.saveMatch(updatedMatch);
  };

  const handleSelectPOM = async (playerId: string) => {
    const updatedMatch: Match = {
      ...match,
      playerOfTheMatchId: playerId,
      updatedAt: new Date().toISOString(),
    };
    setMatch(updatedMatch);
    await DatabaseService.saveMatch(updatedMatch);
  };

  /**
   * Edit / Replace the very last delivery without corrupting stats
   */
  const handleReplaceLastDelivery = async (
    runsBatter: number,
    extraType: ExtraType,
    extraRuns: number
  ) => {
    setShowEditLastModal(false);
    if (currentInnings.deliveries.length === 0) return;

    try {
      const restored = CricketScoringEngine.undoLastDelivery(
        currentInnings,
        match.rules
      );
      const nextInnings = CricketScoringEngine.processBall(
        restored,
        {
          runsBatter,
          extraType,
          extraRuns,
          isWicket: false,
        },
        match.rules
      );
      const updatedList = [...match.innings];
      updatedList[match.currentInningsIndex] = nextInnings;
      const updatedMatch: Match = {
        ...match,
        status: nextInnings.isCompleted ? match.status : 'LIVE',
        winnerTeamId: nextInnings.isCompleted ? match.winnerTeamId : undefined,
        winMargin: nextInnings.isCompleted ? match.winMargin : undefined,
        winType: nextInnings.isCompleted ? match.winType : undefined,
        innings: updatedList,
        updatedAt: new Date().toISOString(),
      };
      setMatch(updatedMatch);
      await DatabaseService.saveMatch(updatedMatch);
    } catch (err: any) {
      showMessage('Edit Error', err.message);
    }
  };

  // Compute Test Match Innings Break summary props cleanly
  const isTestBreak = match.format === 'TEST';
  const testCanFollowOn =
    isTestBreak &&
    match.currentInningsIndex === 1 &&
    (match.innings[0]?.totalRuns || 0) - currentInnings.totalRuns >= 200;

  let testBreakTargetLabel: string | undefined;
  let testBreakTargetValue: string | undefined;
  let testBreakSubtext: string | undefined;
  let testBreakCta: string | undefined;

  if (isTestBreak) {
    const tRuns = (tid: string) =>
      match.innings
        .filter((i) => i.battingTeamId === tid)
        .reduce((s, i) => s + i.totalRuns, 0);
    const batTotal = tRuns(currentInnings.battingTeamId);
    const bowlTotal = tRuns(currentInnings.bowlingTeamId);

    if (match.currentInningsIndex === 0) {
      testBreakTargetLabel = `${bowlingTeam.name.toUpperCase()} 1ST INNINGS`;
      testBreakTargetValue = `TRAIL BY ${currentInnings.totalRuns}`;
      testBreakSubtext = 'Follow-on threshold is 200+ runs deficit';
      testBreakCta = 'START 2ND INNINGS';
    } else if (match.currentInningsIndex === 1) {
      const diff = bowlTotal - batTotal;
      testBreakTargetLabel = 'TEST MATCH SITUATION';
      testBreakTargetValue =
        diff > 0
          ? `${battingTeam.shortName} TRAIL BY ${diff}`
          : diff < 0
          ? `${battingTeam.shortName} LEAD BY ${Math.abs(diff)}`
          : 'SCORES LEVEL';
      testBreakSubtext = testCanFollowOn
        ? `Deficit >= 200: ${bowlingTeam.shortName} may enforce Follow-On`
        : `${bowlingTeam.name} prepares to bat 3rd innings`;
      testBreakCta = `START 3RD INNINGS (${bowlingTeam.shortName})`;
    } else if (match.currentInningsIndex === 2) {
      const target4 = Math.max(1, batTotal - bowlTotal + 1);
      testBreakTargetLabel = `TARGET FOR ${bowlingTeam.name.toUpperCase()}`;
      testBreakTargetValue = `${target4} RUNS`;
      testBreakSubtext = '4th Innings Final Test Chase';
      testBreakCta = 'START 4TH INNINGS (CHASE)';
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: COLORS.background }]}>
      <Header
        title={match.title}
        showBack
        onBack={onBack}
        syncStatus={match.syncStatus}
        rightAction={{
          icon: 'share-social-outline',
          onPress: () => ExportService.shareMatch(match),
        }}
      />

      {/* Primary Score Board Banner */}
      <ScoreBanner
        match={match}
        innings={currentInnings}
        onPressChangeBowler={!currentInnings.isCompleted ? handleOpenMidOverBowlerChange : undefined}
      />

      {/* Navigation Sub-Tabs */}
      <View
        style={[
          styles.tabBar,
          { backgroundColor: COLORS.surface, borderBottomColor: COLORS.cardBorder },
        ]}
      >
        {(['SCORING', 'SCORECARD', 'OVERS'] as const).map((tab) => {
          const isActive = activeTab === tab;
          const label =
            tab === 'SCORING' ? '⚡ DECK' : tab === 'SCORECARD' ? '📋 CARD' : '📊 ANALYST';
          return (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tabItem,
                isActive && { borderBottomColor: COLORS.primary },
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabItemText,
                  { color: isActive ? COLORS.primary : COLORS.textTertiary },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Main Tab Content */}
      {activeTab === 'SCORING' && (
        <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
          {/* Keypad */}
          {!currentInnings.isCompleted && (
            <>
              {(currentInnings.targetRuns !== undefined && match.format !== 'TEST') ||
              match.format === 'TEST' ? (
                <View style={styles.modeToolsRow}>
                  {currentInnings.targetRuns !== undefined && match.format !== 'TEST' && (
                    <TouchableOpacity style={styles.modeToolBtn} onPress={handleOpenDlsModal}>
                      <Text style={styles.modeToolBtnText}>☔ DLS REVISE TARGET</Text>
                    </TouchableOpacity>
                  )}
                  {match.format === 'TEST' && (
                    <TouchableOpacity style={styles.modeToolBtn} onPress={handleDrawTestMatch}>
                      <Text style={styles.modeToolBtnText}>🤝 DECLARE TEST DRAW</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : null}

              <ScoringKeypad
                onScoreRuns={handleScoreRuns}
                onExtra={handleExtra}
                onWicketPress={() => setShowWicketModal(true)}
                onUndoPress={handleUndo}
                onManualPress={() => setShowManualModal(true)}
                onSwapStrikePress={handleSwapStrike}
                onChangeBowlerPress={handleOpenMidOverBowlerChange}
                onPenaltyPress={handlePenaltyRuns}
                onEditLastPress={() => setShowEditLastModal(true)}
                onEndInningsPress={handleEndInnings}
                canUndo={currentInnings.deliveries.length > 0}
              />
            </>
          )}

          {currentInnings.isCompleted && (
            <View style={styles.completedNotice}>
              <Text style={styles.completedNoticeTitle}>
                {match.status === 'COMPLETED'
                  ? '🏆 MATCH COMPLETED'
                  : match.status === 'TIED'
                  ? '🤝 MATCH TIED'
                  : 'INNINGS COMPLETED'}
              </Text>
              <TouchableOpacity
                style={styles.viewResultBtn}
                onPress={() =>
                  match.status === 'COMPLETED' || match.status === 'TIED'
                    ? setShowResultModal(true)
                    : setShowInningsBreakModal(true)
                }
              >
                <Text style={styles.viewResultBtnText}>
                  {match.status === 'COMPLETED' || match.status === 'TIED'
                    ? 'VIEW MATCH RESULT'
                    : 'START NEXT INNINGS'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Ball-by-Ball Live Commentary Timeline */}
          <View style={styles.commentarySection}>
            <View style={styles.commentaryHeader}>
              <Text style={styles.commentaryTitle}>BALL-BY-BALL COMMENTARY</Text>
              <Text style={styles.commentaryCount}>
                {currentInnings.deliveries.length} balls
              </Text>
            </View>

            {currentInnings.deliveries.length === 0 ? (
              <Text style={styles.noDeliveriesText}>
                No balls bowled in this innings yet. Tap scoring buttons above!
              </Text>
            ) : (
              [...currentInnings.deliveries].reverse().map((del) => (
                <View key={del.id} style={styles.commentaryCard}>
                  <View style={styles.commentaryBallBadgeCol}>
                    <View
                      style={[
                        styles.commPill,
                        del.isWicket && styles.commPillWicket,
                        del.runsBatter === 4 && styles.commPillFour,
                        del.runsBatter === 6 && styles.commPillSix,
                      ]}
                    >
                      <Text
                        style={[
                          styles.commPillText,
                          del.isWicket && { color: '#FFFFFF' },
                          del.runsBatter === 4 && { color: '#0B0F17' },
                          del.runsBatter === 6 && { color: COLORS.textInverse },
                        ]}
                      >
                        {del.isWicket
                          ? 'W'
                          : del.runsBatter === 0
                          ? '•'
                          : del.runsBatter}
                      </Text>
                    </View>
                    <Text style={styles.commOverNumber}>
                      {del.overNumber}.{del.ballNumberInOver}
                    </Text>
                  </View>

                  <Text style={styles.commText}>{del.commentary}</Text>
                </View>
              ))
            )}
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* SCORECARD TAB */}
      {activeTab === 'SCORECARD' && (
        <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
          {/* Batting Card */}
          <View style={styles.cardSection}>
            <Text style={styles.cardSectionTitle}>BATTING ({battingTeam.shortName})</Text>
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 2, textAlign: 'left' }]}>BATTER</Text>
              <Text style={styles.th}>R</Text>
              <Text style={styles.th}>B</Text>
              <Text style={styles.th}>4s</Text>
              <Text style={styles.th}>6s</Text>
              <Text style={styles.th}>SR</Text>
            </View>

            {Object.values(currentInnings.batters)
              .sort((a, b) => a.battingOrder - b.battingOrder)
              .map((b) => (
                <View key={b.playerId} style={styles.tableRow}>
                  <View style={{ flex: 2 }}>
                    <Text style={styles.tdBatterName}>{b.name}</Text>
                    <Text style={styles.tdDismissal}>
                      {b.isOut ? b.dismissal || 'out' : 'not out'}
                    </Text>
                  </View>
                  <Text style={[styles.td, styles.tdHighlight]}>{b.runs}</Text>
                  <Text style={styles.td}>{b.balls}</Text>
                  <Text style={styles.td}>{b.fours}</Text>
                  <Text style={styles.td}>{b.sixes}</Text>
                  <Text style={styles.td}>{b.strikeRate}</Text>
                </View>
              ))}

            <View style={styles.extrasRow}>
              <Text style={styles.extrasLabel}>Extras</Text>
              <Text style={styles.extrasValue}>
                {currentInnings.extras.total} (b {currentInnings.extras.byes}, lb{' '}
                {currentInnings.extras.legByes}, w {currentInnings.extras.wides}, nb{' '}
                {currentInnings.extras.noBalls}
                {currentInnings.extras.penalties > 0
                  ? `, p ${currentInnings.extras.penalties}`
                  : ''}
                )
              </Text>
            </View>
          </View>

          {/* Bowling Card */}
          <View style={styles.cardSection}>
            <Text style={styles.cardSectionTitle}>BOWLING ({bowlingTeam.shortName})</Text>
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 2, textAlign: 'left' }]}>BOWLER</Text>
              <Text style={styles.th}>O</Text>
              <Text style={styles.th}>M</Text>
              <Text style={styles.th}>R</Text>
              <Text style={styles.th}>W</Text>
              <Text style={styles.th}>ECON</Text>
            </View>

            {Object.values(currentInnings.bowlers).map((bw) => (
              <View key={bw.playerId} style={styles.tableRow}>
                <Text style={[styles.tdBowlerName, { flex: 2 }]}>{bw.name}</Text>
                <Text style={styles.td}>{bw.overs}</Text>
                <Text style={styles.td}>{bw.maidens}</Text>
                <Text style={styles.td}>{bw.runsConceded}</Text>
                <Text style={[styles.td, styles.tdWicket]}>{bw.wickets}</Text>
                <Text style={styles.td}>{bw.economy}</Text>
              </View>
            ))}
          </View>

          {/* Fall of Wickets */}
          {currentInnings.fallOfWickets.length > 0 && (
            <View style={styles.cardSection}>
              <Text style={styles.cardSectionTitle}>FALL OF WICKETS</Text>
              <View style={styles.fowRow}>
                {currentInnings.fallOfWickets.map((fow) => (
                  <View key={fow.wicketNumber} style={styles.fowPill}>
                    <Text style={styles.fowScore}>
                      {fow.score}/{fow.wicketNumber}
                    </Text>
                    <Text style={styles.fowPlayer}>
                      {fow.playerOutName} ({fow.over} ov)
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Visual Partnership Bars */}
          <View style={styles.cardSection}>
            <Text style={styles.cardSectionTitle}>PARTNERSHIP BREAKDOWN</Text>
            {[
              currentInnings.currentPartnership,
              ...currentInnings.completedPartnerships.slice().reverse(),
            ]
              .filter(Boolean)
              .map((p, idx) => {
                const denom = Math.max(1, p.batter1Runs + p.batter2Runs);
                const p1Share = Math.round((p.batter1Runs / denom) * 100);
                const p2Share = 100 - p1Share;
                return (
                  <View key={`part_${idx}`} style={styles.partnershipRow}>
                    <View style={styles.partnershipTop}>
                      <Text style={styles.partnershipName}>
                        {p.batter1Name} ({p.batter1Runs})
                      </Text>
                      <Text style={styles.partnershipTotal}>
                        {p.totalRuns} ({p.balls}b){p.isCurrent ? ' ★' : ''}
                      </Text>
                      <Text style={styles.partnershipName}>
                        ({p.batter2Runs}) {p.batter2Name}
                      </Text>
                    </View>
                    <View style={styles.partnershipBarTrack}>
                      <View
                        style={[
                          styles.partnershipBarLeft,
                          { width: `${p1Share}%`, backgroundColor: COLORS.primary },
                        ]}
                      />
                      <View
                        style={[
                          styles.partnershipBarRight,
                          { width: `${p2Share}%`, backgroundColor: COLORS.secondary },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
          </View>

          <TouchableOpacity
            style={styles.viewFullScorecardBtn}
            onPress={() => onOpenDetailedScorecard(match)}
          >
            <Text style={styles.viewFullScorecardBtnText}>
              OPEN DETAILED SCORECARD & PDF EXPORT →
            </Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* OVERS BREAKDOWN TAB */}
      {activeTab === 'OVERS' && (
        <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
          {/* Manhattan Over-by-Over Runs Chart */}
          <View
            style={[
              styles.cardSection,
              { backgroundColor: COLORS.card, borderColor: COLORS.cardBorder },
            ]}
          >
            <Text style={[styles.cardSectionTitle, { color: COLORS.primary }]}>
              MANHATTAN — RUNS PER OVER
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.manhattanContainer}>
                {Array.from(
                  { length: Math.ceil(currentInnings.legalBalls / bpo) || 1 },
                  (_, i) => i
                ).map((overIdx) => {
                  const dels = currentInnings.deliveries.filter(
                    (d) => d.overNumber === overIdx
                  );
                  const runs = dels.reduce(
                    (sum, d) => sum + d.runsBatter + d.runsExtras,
                    0
                  );
                  const wkts = dels.filter((d) => d.isWicket).length;
                  const barHeight = Math.min(90, Math.max(8, runs * 3.5));

                  return (
                    <View key={overIdx} style={styles.manhattanCol}>
                      <Text style={[styles.manhattanRunsLabel, { color: COLORS.textPrimary }]}>
                        {runs}
                      </Text>
                      {wkts > 0 && (
                        <View
                          style={[
                            styles.manhattanWicketDot,
                            { backgroundColor: COLORS.wicketRed },
                          ]}
                        >
                          <Text style={styles.manhattanWicketText}>{wkts}W</Text>
                        </View>
                      )}
                      <View
                        style={[
                          styles.manhattanBar,
                          {
                            height: barHeight,
                            backgroundColor:
                              runs >= 12 ? COLORS.gold : COLORS.primary,
                          },
                        ]}
                      />
                      <Text style={[styles.manhattanOverLabel, { color: COLORS.textTertiary }]}>
                        {match.format === '100BALL' ? `S${overIdx + 1}` : `Ov ${overIdx + 1}`}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* Cumulative Score Worm (Innings 1 vs Innings 2 Comparison) */}
          {match.innings.length >= 2 && match.innings[0] && (
            <View
              style={[
                styles.cardSection,
                { backgroundColor: COLORS.card, borderColor: COLORS.cardBorder },
              ]}
            >
              <Text style={[styles.cardSectionTitle, { color: COLORS.primary }]}>
                SCORE WORM — INNINGS COMPARISON
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.manhattanContainer}>
                  {(() => {
                    const innA = match.innings[0];
                    const innB = currentInnings.id === innA.id ? match.innings[1] : currentInnings;
                    const maxOverCount = Math.max(
                      Math.ceil(innA.legalBalls / bpo),
                      Math.ceil(innB.legalBalls / bpo),
                      1
                    );
                    const maxRunsEnd = Math.max(innA.totalRuns, innB.totalRuns, 20);
                    return Array.from({ length: maxOverCount }, (_, overIdx) => {
                      const cumA = innA.deliveries
                        .filter((d) => d.overNumber <= overIdx)
                        .reduce((s, d) => s + d.runsBatter + d.runsExtras, 0);
                      const cumB = innB.deliveries
                        .filter((d) => d.overNumber <= overIdx)
                        .reduce((s, d) => s + d.runsBatter + d.runsExtras, 0);
                      const hasA = overIdx * bpo < innA.legalBalls || innA.deliveries.some((d) => d.overNumber === overIdx);
                      const hasB = overIdx * bpo < innB.legalBalls || innB.deliveries.some((d) => d.overNumber === overIdx);
                      return (
                        <View key={`worm_${overIdx}`} style={styles.manhattanCol}>
                          <View style={styles.wormBarsPair}>
                            {hasA && (
                              <View
                                style={[
                                  styles.wormBar,
                                  {
                                    height: Math.max(6, Math.round((cumA / maxRunsEnd) * 84)),
                                    backgroundColor: match.team1.color || COLORS.secondary,
                                  },
                                ]}
                              />
                            )}
                            {hasB && (
                              <View
                                style={[
                                  styles.wormBar,
                                  {
                                    height: Math.max(6, Math.round((cumB / maxRunsEnd) * 84)),
                                    backgroundColor: COLORS.primary,
                                  },
                                ]}
                              />
                            )}
                          </View>
                          <Text style={[styles.manhattanOverLabel, { color: COLORS.textTertiary }]}>
                            {overIdx + 1}
                          </Text>
                        </View>
                      );
                    });
                  })()}
                </View>
              </ScrollView>
            </View>
          )}

          <Text style={[styles.cardSectionTitle, { color: COLORS.primary, marginHorizontal: SPACING.md, marginTop: SPACING.md }]}>
            {match.format === '100BALL' ? 'SET-BY-SET BREAKDOWN' : 'OVER-BY-OVER BREAKDOWN'}
          </Text>
          {Array.from(
            { length: Math.ceil(currentInnings.legalBalls / bpo) || 1 },
            (_, i) => i
          ).map((overIdx) => {
            const deliveries = currentInnings.deliveries.filter(
              (d) => d.overNumber === overIdx
            );
            const runsInOver = deliveries.reduce(
              (sum, d) => sum + d.runsBatter + d.runsExtras,
              0
            );
            const wicketsInOver = deliveries.filter((d) => d.isWicket).length;
            const bowler = deliveries[0]
              ? currentInnings.bowlers[deliveries[0].bowlerId]?.name
              : 'Bowler';

            return (
              <View key={overIdx} style={styles.overCard}>
                <View style={styles.overHeader}>
                  <Text style={styles.overIndexTitle}>
                    {match.format === '100BALL' ? `Set ${overIdx + 1}` : `Over ${overIdx + 1}`}
                  </Text>
                  <Text style={styles.overBowlerName}>{bowler}</Text>
                  <Text style={styles.overRunsSummary}>
                    {runsInOver} runs • {wicketsInOver} wkt
                  </Text>
                </View>
                <View style={styles.overBallsRow}>
                  {deliveries.map((del) => (
                    <View
                      key={del.id}
                      style={[
                        styles.overBallPill,
                        del.isWicket && styles.commPillWicket,
                        del.runsBatter === 4 && styles.commPillFour,
                        del.runsBatter === 6 && styles.commPillSix,
                      ]}
                    >
                      <Text
                        style={[
                          styles.overBallPillText,
                          del.isWicket && { color: '#FFFFFF' },
                          del.runsBatter === 4 && { color: '#0B0F17' },
                          del.runsBatter === 6 && { color: COLORS.textInverse },
                        ]}
                      >
                        {del.isWicket
                          ? 'W'
                          : del.runsBatter === 0
                          ? '•'
                          : del.runsBatter}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* Modals */}
      <WicketModal
        visible={showWicketModal}
        isFreeHit={Boolean(currentInnings.isFreeHit)}
        strikerName={striker.name}
        nonStrikerName={nonStriker.name}
        strikerId={currentInnings.currentStrikerId}
        nonStrikerId={currentInnings.currentNonStrikerId}
        availableBatters={availableBatters}
        fielders={bowlingTeam.players || []}
        onConfirm={handleConfirmWicket}
        onCancel={() => setShowWicketModal(false)}
      />

      <ManualScoreModal
        visible={showManualModal}
        innings={currentInnings}
        ballsPerOver={bpo}
        onSave={handleSaveManual}
        onClose={() => setShowManualModal(false)}
      />

      <BowlerChangeModal
        visible={showBowlerModal}
        overNumber={completedOverData.overNumber}
        lastBowlerId={completedOverData.lastBowlerId}
        maxOversPerBowler={
          currentInnings.totalOvers === 1 ? 1 : match.rules.maxOversPerBowler
        }
        isMaiden={completedOverData.isMaiden}
        isMidOver={isMidOverBowlerChange}
        bowlingTeamPlayers={bowlingTeam.players || []}
        bowlersStats={currentInnings.bowlers}
        onSelectBowler={handleSelectNextBowler}
        onCancel={() => setShowBowlerModal(false)}
      />

      <InningsBreakModal
        visible={showInningsBreakModal}
        firstInnings={match.innings[match.currentInningsIndex]}
        battingTeam1={battingTeam}
        bowlingTeam2={bowlingTeam}
        ballsPerOver={bpo}
        targetLabelOverride={testBreakTargetLabel}
        targetValueOverride={testBreakTargetValue}
        subtextOverride={testBreakSubtext}
        ctaLabelOverride={testBreakCta}
        canFollowOn={testCanFollowOn}
        onEnforceFollowOn={(s, ns, bw) => handleStartSecondInnings(s, ns, bw, true)}
        onStartSecondInnings={(s, ns, bw) => handleStartSecondInnings(s, ns, bw, false)}
      />

      <MatchResultModal
        visible={showResultModal}
        match={match}
        onClose={() => setShowResultModal(false)}
        onSelectPOM={handleSelectPOM}
        onStartSuperOver={handleStartSuperOver}
      />

      {/* Extras Quick-Picker Modal (T20I Extras Combinations) */}
      <Modal
        visible={pendingExtraType !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingExtraType(null)}
      >
        <View style={styles.extraModalOverlay}>
          <View style={styles.extraModalCard}>
            <Text style={styles.extraModalTitle}>
              {pendingExtraType === 'WIDE'
                ? 'WIDE BALL — SELECT RUNS'
                : pendingExtraType === 'NO_BALL'
                ? 'NO BALL — SELECT RUNS'
                : pendingExtraType === 'BYE'
                ? 'BYES — SELECT RUNS'
                : 'LEG BYES — SELECT RUNS'}
            </Text>
            <Text style={styles.extraModalSub}>
              {pendingExtraType === 'WIDE'
                ? 'Wide adds +1 penalty. Select any extra runs taken:'
                : pendingExtraType === 'NO_BALL'
                ? 'No Ball adds +1 penalty & Free Hit next ball:'
                : 'Select number of runs completed:'}
            </Text>

            <View style={styles.extraOptionsGrid}>
              {pendingExtraType === 'WIDE' &&
                [
                  { label: 'Wide (1)', runsBatter: 0, extraRuns: 0 },
                  { label: 'Wd + 1 (2)', runsBatter: 0, extraRuns: 1 },
                  { label: 'Wd + 2 (3)', runsBatter: 0, extraRuns: 2 },
                  { label: 'Wd + 4 (5)', runsBatter: 0, extraRuns: 4 },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    style={styles.extraOptionBtn}
                    onPress={() => submitExtra(opt.runsBatter, opt.extraRuns)}
                  >
                    <Text style={styles.extraOptionText}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}

              {pendingExtraType === 'NO_BALL' &&
                [
                  { label: 'NB Only (1)', runsBatter: 0, extraRuns: 0 },
                  { label: 'NB + 1 Bat', runsBatter: 1, extraRuns: 0 },
                  { label: 'NB + 2 Bat', runsBatter: 2, extraRuns: 0 },
                  { label: 'NB + 4 Bat', runsBatter: 4, extraRuns: 0 },
                  { label: 'NB + 6 Bat', runsBatter: 6, extraRuns: 0 },
                  { label: 'NB + 1 Bye', runsBatter: 0, extraRuns: 1 },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    style={styles.extraOptionBtn}
                    onPress={() => submitExtra(opt.runsBatter, opt.extraRuns)}
                  >
                    <Text style={styles.extraOptionText}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}

              {(pendingExtraType === 'BYE' || pendingExtraType === 'LEG_BYE') &&
                [1, 2, 3, 4].map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={styles.extraOptionBtn}
                    onPress={() => submitExtra(0, r)}
                  >
                    <Text style={styles.extraOptionText}>
                      {r} {pendingExtraType === 'BYE' ? 'Bye' : 'LB'}
                      {r > 1 ? 's' : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
            </View>

            <TouchableOpacity
              style={styles.extraCancelBtn}
              onPress={() => setPendingExtraType(null)}
            >
              <Text style={styles.extraCancelText}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* DLS / Rain Target Revision Modal */}
      <Modal
        visible={showDlsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDlsModal(false)}
      >
        <View style={styles.extraModalOverlay}>
          <View style={styles.extraModalCard}>
            <Text style={styles.extraModalTitle}>☔ DLS / RAIN TARGET REVISION</Text>
            <Text style={styles.extraModalSub}>
              Adjust revised chase target runs and total overs for this innings:
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: SPACING.md }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.extrasLabel}>Revised Target Runs</Text>
                <TextInput
                  style={styles.dlsInput}
                  keyboardType="number-pad"
                  value={dlsTargetInput}
                  onChangeText={setDlsTargetInput}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.extrasLabel}>Revised Overs</Text>
                <TextInput
                  style={styles.dlsInput}
                  keyboardType="number-pad"
                  value={dlsOversInput}
                  onChangeText={setDlsOversInput}
                />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.extraCancelBtn, { flex: 1 }]}
                onPress={() => setShowDlsModal(false)}
              >
                <Text style={styles.extraCancelText}>CANCEL</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewResultBtn, { flex: 1, alignItems: 'center' }]}
                onPress={handleSaveDlsRevision}
              >
                <Text style={styles.viewResultBtnText}>APPLY DLS</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Last Delivery Quick-Correct Modal */}
      <Modal
        visible={showEditLastModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditLastModal(false)}
      >
        <View style={styles.extraModalOverlay}>
          <View style={styles.extraModalCard}>
            <Text style={styles.extraModalTitle}>✎ CORRECT LAST DELIVERY</Text>
            <Text style={styles.extraModalSub}>
              {currentInnings.deliveries.length > 0
                ? `Current: ${currentInnings.deliveries[currentInnings.deliveries.length - 1].commentary}`
                : 'No delivery recorded yet.'}
            </Text>

            <View style={styles.extraOptionsGrid}>
              {[
                { label: 'Dot (0)', runs: 0, type: 'NONE' as ExtraType, extra: 0 },
                { label: '1 Run', runs: 1, type: 'NONE' as ExtraType, extra: 0 },
                { label: '2 Runs', runs: 2, type: 'NONE' as ExtraType, extra: 0 },
                { label: '3 Runs', runs: 3, type: 'NONE' as ExtraType, extra: 0 },
                { label: '4 (FOUR)', runs: 4, type: 'NONE' as ExtraType, extra: 0 },
                { label: '6 (SIX)', runs: 6, type: 'NONE' as ExtraType, extra: 0 },
                { label: 'Wide (1)', runs: 0, type: 'WIDE' as ExtraType, extra: 0 },
                { label: 'No Ball (1)', runs: 0, type: 'NO_BALL' as ExtraType, extra: 0 },
                { label: '1 Bye', runs: 0, type: 'BYE' as ExtraType, extra: 1 },
                { label: '1 Leg-Bye', runs: 0, type: 'LEG_BYE' as ExtraType, extra: 1 },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.label}
                  style={styles.extraOptionBtn}
                  onPress={() => handleReplaceLastDelivery(opt.runs, opt.type, opt.extra)}
                >
                  <Text style={styles.extraOptionText}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.extraCancelBtn}
              onPress={() => setShowEditLastModal(false)}
            >
              <Text style={styles.extraCancelText}>CLOSE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    marginTop: SPACING.xs,
  },
  tabItem: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: COLORS.primary,
  },
  tabItemText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textTertiary,
    letterSpacing: 1,
  },
  tabItemTextActive: {
    color: COLORS.primary,
  },
  tabContent: {
    flex: 1,
  },
  completedNotice: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    margin: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  completedNoticeTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  viewResultBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  viewResultBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.textInverse,
  },
  modeToolsRow: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
  },
  modeToolBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  modeToolBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  dlsInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 44,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 6,
  },
  commentarySection: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
  },
  commentaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  commentaryTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textTertiary,
    letterSpacing: 1,
  },
  commentaryCount: {
    fontSize: 11,
    color: COLORS.textTertiary,
  },
  noDeliveriesText: {
    fontSize: 13,
    color: COLORS.textTertiary,
    fontStyle: 'italic',
    paddingVertical: SPACING.md,
    textAlign: 'center',
  },
  commentaryCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
  },
  commentaryBallBadgeCol: {
    alignItems: 'center',
    marginRight: SPACING.md,
    width: 36,
  },
  commPill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commPillWicket: {
    backgroundColor: COLORS.wicketRed,
  },
  commPillFour: {
    backgroundColor: COLORS.fourYellow,
  },
  commPillSix: {
    backgroundColor: COLORS.primary,
  },
  commPillText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  commOverNumber: {
    fontSize: 10,
    color: COLORS.textTertiary,
    marginTop: 2,
    fontWeight: '700',
  },
  commText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  cardSection: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  cardSectionTitle: {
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
  tdBatterName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tdDismissal: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 1,
  },
  tdBowlerName: {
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
  tdHighlight: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  tdWicket: {
    color: COLORS.wicketRed,
    fontWeight: '800',
  },
  extrasRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginTop: 4,
  },
  extrasLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  extrasValue: {
    fontSize: 12,
    color: COLORS.textTertiary,
  },
  fowRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fowPill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  fowScore: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  fowPlayer: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  viewFullScorecardBtn: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  viewFullScorecardBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  overCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginHorizontal: SPACING.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  overHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  overIndexTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  overBowlerName: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  overRunsSummary: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  overBallsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  overBallPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overBallPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  extraModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  extraModalCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  extraModalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.extraOrange,
    letterSpacing: 0.8,
  },
  extraModalSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: SPACING.md,
  },
  extraOptionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  extraOptionBtn: {
    minWidth: '47%',
    flex: 1,
    backgroundColor: COLORS.surface,
    paddingVertical: 14,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
  },
  extraOptionText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  extraCancelBtn: {
    marginTop: SPACING.md,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  extraCancelText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  manhattanContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingTop: 12,
    minHeight: 130,
  },
  manhattanCol: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 32,
  },
  manhattanRunsLabel: {
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 4,
  },
  manhattanWicketDot: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 6,
    marginBottom: 3,
  },
  manhattanWicketText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  manhattanBar: {
    width: 18,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  manhattanOverLabel: {
    fontSize: 9,
    fontWeight: '700',
    marginTop: 4,
  },
  partnershipRow: {
    marginBottom: 10,
  },
  partnershipTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  partnershipName: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    flex: 1,
  },
  partnershipTotal: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginHorizontal: 6,
  },
  partnershipBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  partnershipBarLeft: {
    height: '100%',
  },
  partnershipBarRight: {
    height: '100%',
  },
  wormBarsPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  wormBar: {
    width: 7,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
});
