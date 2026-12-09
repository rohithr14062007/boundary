import {
  InningsState,
  Delivery,
  ExtraType,
  WicketType,
  BatterStats,
  BowlerStats,
  FallOfWicket,
  Partnership,
  MatchRules,
} from '../types';

export interface BallInput {
  runsBatter: number; // 0, 1, 2, 3, 4, 6
  extraType: ExtraType;
  extraRuns: number; // additional extra runs (e.g. 1 for wide, or 4 for wide + 4 byes)
  isWicket: boolean;
  wicketType?: WicketType;
  dismissedPlayerId?: string; // striker or non-striker
  assistedPlayerId?: string; // fielder who caught/ran out/stumped
  assistedPlayerName?: string; // fielder display name for scorecard dismissal
  newBatterId?: string; // incoming batter if wicket fell
  newBatterName?: string;
  customCommentary?: string;
}

export class CricketScoringEngine {
  /**
   * Helper to format balls into cricket overs format (e.g. 17 balls -> "2.5")
   */
  static formatOvers(legalBalls: number, ballsPerOver = 6): string {
    const bpo = ballsPerOver || 6;
    const completedOvers = Math.floor(legalBalls / bpo);
    const ballsInOver = legalBalls % bpo;
    return `${completedOvers}.${ballsInOver}`;
  }

  /**
   * Decimal overs for run rate calculations (e.g. 17 balls -> 2.8333)
   */
  static decimalOvers(legalBalls: number, ballsPerOver = 6): number {
    if (legalBalls <= 0) return 0;
    const bpo = ballsPerOver || 6;
    return Math.floor(legalBalls / bpo) + (legalBalls % bpo) / bpo;
  }

  /**
   * Calculate Current Run Rate (CRR)
   */
  static calculateCRR(totalRuns: number, legalBalls: number, ballsPerOver = 6): number {
    const overs = this.decimalOvers(legalBalls, ballsPerOver);
    if (overs <= 0) return 0;
    return Number((totalRuns / overs).toFixed(2));
  }

  /**
   * Calculate Required Run Rate (RRR)
   */
  static calculateRRR(
    targetRuns: number,
    currentRuns: number,
    remainingBalls: number,
    ballsPerOver = 6
  ): number {
    if (currentRuns >= targetRuns) return 0;
    if (remainingBalls <= 0) return 99.99;
    const bpo = ballsPerOver || 6;
    const requiredRuns = targetRuns - currentRuns;
    const remainingOvers = remainingBalls / bpo;
    return Number((requiredRuns / remainingOvers).toFixed(2));
  }

  /**
   * Process a single delivery and return an immutable updated InningsState
   */
  static processBall(
    state: InningsState,
    input: BallInput,
    rules: MatchRules = {
      wideRuns: 1,
      noBallRuns: 1,
      freeHitOnNoBall: true,
      maxOversPerBowler: 4,
      ballsPerOver: 6,
    }
  ): InningsState {
    if (state.isCompleted) {
      throw new Error('Innings is already completed');
    }

    const {
      runsBatter,
      extraType,
      extraRuns,
      isWicket,
      wicketType,
      dismissedPlayerId,
      assistedPlayerId,
      assistedPlayerName,
      newBatterId,
      newBatterName,
    } = input;

    // 0. T20I Free Hit Dismissal Guard
    // On a Free Hit, a batter can ONLY be out Run Out, Obstructing the Field, or Hit the Ball Twice.
    const FREE_HIT_LEGAL_DISMISSALS: WicketType[] = [
      'RUN_OUT',
      'OBSTRUCTING_FIELD',
      'HIT_BALL_TWICE',
      'RETIRED_HURT',
    ];
    if (
      state.isFreeHit &&
      isWicket &&
      wicketType &&
      !FREE_HIT_LEGAL_DISMISSALS.includes(wicketType)
    ) {
      throw new Error(
        `Free Hit active: Batter cannot be dismissed ${wicketType.replace('_', ' ')}. Only Run Out, Obstructing Field, or Hit Ball Twice allowed.`
      );
    }

    // 1. Determine delivery legality (Wides, No-Balls, and standalone Penalty awards do not consume a legal ball)
    const isLegalDelivery =
      extraType !== 'WIDE' && extraType !== 'NO_BALL' && extraType !== 'PENALTY';

    // 2. Compute runs
    let totalExtraRuns = 0;
    if (extraType === 'WIDE') {
      totalExtraRuns = rules.wideRuns + extraRuns;
    } else if (extraType === 'NO_BALL') {
      totalExtraRuns = rules.noBallRuns + extraRuns;
    } else if (extraType === 'BYE' || extraType === 'LEG_BYE') {
      totalExtraRuns = extraRuns > 0 ? extraRuns : 0;
    } else if (extraType === 'PENALTY') {
      totalExtraRuns = extraRuns;
    }

    const bpo = rules.ballsPerOver || 6;
    const deliveryTotalRuns = runsBatter + totalExtraRuns;
    const newTotalRuns = state.totalRuns + deliveryTotalRuns;
    const newLegalBalls = isLegalDelivery
      ? state.legalBalls + 1
      : state.legalBalls;

    const currentOver = Math.floor(state.legalBalls / bpo);
    const ballInOver = (state.legalBalls % bpo) + (isLegalDelivery ? 1 : 0);

    // Clone batters and bowlers
    const newBatters = { ...state.batters };
    const newBowlers = { ...state.bowlers };
    const newExtras = { ...state.extras };
    const newFOW: FallOfWicket[] = [...state.fallOfWickets];

    // Ensure current striker and bowler exist in stats
    const striker = newBatters[state.currentStrikerId] || {
      playerId: state.currentStrikerId,
      name: 'Striker',
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      strikeRate: 0,
      isOut: false,
      battingOrder: Object.keys(newBatters).length + 1,
    };

    const bowler = newBowlers[state.currentBowlerId] || {
      playerId: state.currentBowlerId,
      name: 'Bowler',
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

    // 3. Update Batter Stats
    // Wide balls and standalone Penalty awards do NOT count as a ball faced for the batter
    const batterFacedBall = extraType !== 'WIDE' && extraType !== 'PENALTY';
    const updatedStrikerRuns = striker.runs + runsBatter;
    const updatedStrikerBalls = striker.balls + (batterFacedBall ? 1 : 0);
    const updatedFours = striker.fours + (runsBatter === 4 ? 1 : 0);
    const updatedSixes = striker.sixes + (runsBatter === 6 ? 1 : 0);
    const updatedStrikeRate =
      updatedStrikerBalls > 0
        ? Number(((updatedStrikerRuns / updatedStrikerBalls) * 100).toFixed(1))
        : 0;

    newBatters[state.currentStrikerId] = {
      ...striker,
      runs: updatedStrikerRuns,
      balls: updatedStrikerBalls,
      fours: updatedFours,
      sixes: updatedSixes,
      strikeRate: updatedStrikeRate,
    };

    // 4. Update Extras
    if (extraType === 'WIDE') {
      newExtras.wides += totalExtraRuns;
    } else if (extraType === 'NO_BALL') {
      // No-ball penalty goes to noBalls; additional extra runs taken off a no-ball are byes
      newExtras.noBalls += rules.noBallRuns;
      if (extraRuns > 0) {
        newExtras.byes += extraRuns;
      }
    } else if (extraType === 'BYE') {
      newExtras.byes += totalExtraRuns;
    } else if (extraType === 'LEG_BYE') {
      newExtras.legByes += totalExtraRuns;
    } else if (extraType === 'PENALTY') {
      newExtras.penalties += totalExtraRuns;
    }
    newExtras.total =
      newExtras.wides +
      newExtras.noBalls +
      newExtras.byes +
      newExtras.legByes +
      newExtras.penalties;

    // 5. Update Bowler Stats
    // Bowler concedes: batter runs + wides + no-ball penalty.
    // (Byes & Leg-byes — including byes taken off a No-Ball — are NOT charged to the bowler)
    let bowlerRunsConceded = runsBatter;
    if (extraType === 'WIDE') {
      bowlerRunsConceded += totalExtraRuns;
      bowler.wides += 1;
    } else if (extraType === 'NO_BALL') {
      bowlerRunsConceded += rules.noBallRuns;
      bowler.noBalls += 1;
    }

    const updatedBowlerBalls = bowler.ballsBowled + (isLegalDelivery ? 1 : 0);
    const updatedBowlerRuns = bowler.runsConceded + bowlerRunsConceded;
    const isDotBall = deliveryTotalRuns === 0 && isLegalDelivery;
    const updatedBowlerDots = bowler.dots + (isDotBall ? 1 : 0);

    // Bowler gets credit for wickets EXCEPT run out, retired hurt, obstructing field, hit ball twice
    const bowlerCreditedWicket =
      isWicket &&
      wicketType !== 'RUN_OUT' &&
      wicketType !== 'RETIRED_HURT' &&
      wicketType !== 'OBSTRUCTING_FIELD' &&
      wicketType !== 'HIT_BALL_TWICE';

    const updatedBowlerWickets =
      bowler.wickets + (bowlerCreditedWicket ? 1 : 0);

    const bowlerDecimalOvers = this.decimalOvers(updatedBowlerBalls, bpo);
    const updatedBowlerEconomy =
      bowlerDecimalOvers > 0
        ? Number((updatedBowlerRuns / bowlerDecimalOvers).toFixed(2))
        : 0;

    newBowlers[state.currentBowlerId] = {
      ...bowler,
      ballsBowled: updatedBowlerBalls,
      overs: Number(this.formatOvers(updatedBowlerBalls, bpo)),
      runsConceded: updatedBowlerRuns,
      wickets: updatedBowlerWickets,
      dots: updatedBowlerDots,
      economy: updatedBowlerEconomy,
    };

    // 6. Handle Wickets (Retired Hurt does NOT count as a team wicket)
    let newTotalWickets = state.totalWickets;
    let nextStrikerId = state.currentStrikerId;
    let nextNonStrikerId = state.currentNonStrikerId;

    if (isWicket && wicketType) {
      const countsAsWicket = wicketType !== 'RETIRED_HURT';
      if (countsAsWicket) {
        newTotalWickets += 1;
      }
      const outPlayerId = dismissedPlayerId || state.currentStrikerId;
      const outBatter = newBatters[outPlayerId];
      const fielderName = assistedPlayerName || 'Player';

      let dismissalText = wicketType.toLowerCase().replace(/_/g, ' ');
      if (wicketType === 'BOWLED') {
        dismissalText = `b ${bowler.name}`;
      } else if (wicketType === 'CAUGHT') {
        dismissalText =
          assistedPlayerId || assistedPlayerName
            ? `c ${fielderName} b ${bowler.name}`
            : `c & b ${bowler.name}`;
      } else if (wicketType === 'LBW') {
        dismissalText = `lbw b ${bowler.name}`;
      } else if (wicketType === 'STUMPED') {
        dismissalText = `st ${fielderName} b ${bowler.name}`;
      } else if (wicketType === 'RUN_OUT') {
        dismissalText =
          assistedPlayerId || assistedPlayerName
            ? `run out (${fielderName})`
            : `run out`;
      } else if (wicketType === 'RETIRED_HURT') {
        dismissalText = `retired hurt`;
      } else if (wicketType === 'HIT_WICKET') {
        dismissalText = `hit wicket b ${bowler.name}`;
      }

      if (outBatter) {
        newBatters[outPlayerId] = {
          ...outBatter,
          isOut: countsAsWicket,
          dismissal: dismissalText,
          dismissalType: wicketType,
          dismissedByBowlerId: bowlerCreditedWicket
            ? state.currentBowlerId
            : undefined,
          assistedByPlayerId: assistedPlayerId,
        };
      }

      // Record Fall of Wicket (only for actual wickets, not Retired Hurt)
      if (countsAsWicket) {
        newFOW.push({
          wicketNumber: newTotalWickets,
          score: newTotalRuns,
          over: this.formatOvers(newLegalBalls),
          playerOutId: outPlayerId,
          playerOutName: outBatter ? outBatter.name : 'Batter',
        });
      }

      // Assign incoming new batter if available (never allow duplicate crease batter)
      if (
        newBatterId &&
        newBatterId !== state.currentStrikerId &&
        newBatterId !== state.currentNonStrikerId
      ) {
        if (outPlayerId === state.currentStrikerId) {
          nextStrikerId = newBatterId;
        } else {
          nextNonStrikerId = newBatterId;
        }

        if (!newBatters[newBatterId]) {
          newBatters[newBatterId] = {
            playerId: newBatterId,
            name: newBatterName || `Batter ${Object.keys(newBatters).length + 1}`,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            strikeRate: 0,
            isOut: false,
            battingOrder: Object.keys(newBatters).length + 1,
          };
        }
      }
    }

    // 7. Strike Rotation
    // Physical runs completed by batters crossing:
    // - Runs off bat (including off No-Ball)
    // - Byes & Leg-byes
    // - Additional runs run on a Wide or No-Ball (excluding the 1-run penalty)
    // Under ICC T20I Law 18.11, when a batter is Caught, the new batter takes strike regardless of crossing.
    const physicalRuns =
      runsBatter +
      (extraType === 'BYE' || extraType === 'LEG_BYE'
        ? totalExtraRuns
        : extraType === 'WIDE' || extraType === 'NO_BALL'
        ? extraRuns
        : 0);
    const isOddRun = physicalRuns % 2 === 1;

    if (isOddRun && (!isWicket || wicketType === 'RUN_OUT' || wicketType === 'RETIRED_HURT')) {
      const temp = nextStrikerId;
      nextStrikerId = nextNonStrikerId;
      nextNonStrikerId = temp;
    }

    // End of over check: `bpo` legal balls (6 standard, 5 in 100-ball sets)
    const isOverComplete = isLegalDelivery && newLegalBalls % bpo === 0;
    if (isOverComplete) {
      // At the end of over, batsmen swap ends (over bowled from opposite end)
      const temp = nextStrikerId;
      nextStrikerId = nextNonStrikerId;
      nextNonStrikerId = temp;

      // Check for maiden over: 6 consecutive balls in this over conceded 0 runs by bowler
      const deliveriesInThisOver = state.deliveries.filter(
        (d) => d.overNumber === currentOver
      );
      const runsInThisOver =
        deliveriesInThisOver.reduce(
          (sum, d) =>
            sum +
            d.runsBatter +
            (d.extraType === 'WIDE'
              ? d.runsExtras
              : d.extraType === 'NO_BALL'
              ? rules.noBallRuns
              : 0),
          0
        ) + bowlerRunsConceded;

      if (runsInThisOver === 0) {
        newBowlers[state.currentBowlerId].maidens += 1;
      }
    }

    // T20I Free Hit State Transition:
    // - No-Ball sets Free Hit for next delivery
    // - Wide on a Free Hit carries the Free Hit over
    // - Legal ball clears the Free Hit
    const nextIsFreeHit =
      extraType === 'NO_BALL'
        ? Boolean(rules.freeHitOnNoBall)
        : extraType === 'WIDE' || extraType === 'PENALTY'
        ? Boolean(state.isFreeHit)
        : false;

    // 8. Generate Commentary String
    let commentary = input.customCommentary;
    if (!commentary) {
      commentary = this.generateBallCommentary(
        this.formatOvers(newLegalBalls, bpo),
        bowler.name,
        striker.name,
        runsBatter,
        extraType,
        totalExtraRuns,
        isWicket,
        wicketType
      );
    }

    // 9. Delivery record for history & undo
    const newDelivery: Delivery = {
      id: `del_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      inningsId: state.id,
      overNumber: currentOver,
      ballNumberInOver: ballInOver,
      legalBallNumberInOver: (state.legalBalls % bpo) + (isLegalDelivery ? 1 : 0),
      bowlerId: state.currentBowlerId,
      strikerId: state.currentStrikerId,
      nonStrikerId: state.currentNonStrikerId,
      runsBatter,
      runsExtras: totalExtraRuns,
      extraType,
      isLegalDelivery,
      isWicket,
      wicketType,
      dismissedPlayerId,
      assistedPlayerId,
      assistedPlayerName,
      newBatterId,
      newBatterName,
      strikerRunsBefore: striker.runs,
      bowlerRunsBefore: bowler.runsConceded,
      commentary,
      timestamp: new Date().toISOString(),
    };

    // 10. Partnerships
    const updatedPartnership: Partnership = {
      ...state.currentPartnership,
      totalRuns: state.currentPartnership.totalRuns + deliveryTotalRuns,
      balls: state.currentPartnership.balls + (isLegalDelivery ? 1 : 0),
      batter1Runs:
        state.currentPartnership.batter1Id === state.currentStrikerId
          ? state.currentPartnership.batter1Runs + runsBatter
          : state.currentPartnership.batter1Runs,
      batter2Runs:
        state.currentPartnership.batter2Id === state.currentStrikerId
          ? state.currentPartnership.batter2Runs + runsBatter
          : state.currentPartnership.batter2Runs,
    };

    let completedPartnerships = [...state.completedPartnerships];
    let nextPartnership = updatedPartnership;

    if (isWicket && newBatterId) {
      completedPartnerships.push({
        ...updatedPartnership,
        isCurrent: false,
      });

      const survivingBatterId =
        dismissedPlayerId === state.currentStrikerId
          ? state.currentNonStrikerId
          : state.currentStrikerId;
      const survivingBatterName =
        newBatters[survivingBatterId]?.name || 'Batter';

      nextPartnership = {
        batter1Id: survivingBatterId,
        batter1Name: survivingBatterName,
        batter1Runs: 0,
        batter2Id: newBatterId,
        batter2Name: newBatterName || 'New Batter',
        batter2Runs: 0,
        totalRuns: 0,
        balls: 0,
        isCurrent: true,
      };
    }

    // 11. Check Innings Completion
    // Maximum overs reached OR all-out (maxWickets, default 10) OR Target reached in chase
    const maxBalls = state.totalOvers * bpo;
    const maxWickets = state.maxWickets ?? 10;
    const isAllOut = newTotalWickets >= maxWickets;
    const isOversLimitReached = state.totalOvers > 0 && newLegalBalls >= maxBalls;
    const isTargetChased =
      state.targetRuns !== undefined && newTotalRuns >= state.targetRuns;

    const isInningsComplete =
      isAllOut || isOversLimitReached || isTargetChased;

    return {
      ...state,
      totalRuns: newTotalRuns,
      totalWickets: newTotalWickets,
      legalBalls: newLegalBalls,
      isFreeHit: nextIsFreeHit,
      isCompleted: isInningsComplete,
      currentStrikerId: nextStrikerId,
      currentNonStrikerId: nextNonStrikerId,
      batters: newBatters,
      bowlers: newBowlers,
      extras: newExtras,
      fallOfWickets: newFOW,
      deliveries: [...state.deliveries, newDelivery],
      currentPartnership: nextPartnership,
      completedPartnerships,
    };
  }

  /**
   * Undo the last delivery and recalculate the exact previous state safely.
   */
  static undoLastDelivery(
    initialInningsState: InningsState,
    rules: MatchRules
  ): InningsState {
    if (initialInningsState.deliveries.length === 0) {
      return initialInningsState;
    }

    const deliveriesToReplay = initialInningsState.deliveries.slice(0, -1);

    const firstDel = initialInningsState.deliveries[0];
    const openingStrikerId = firstDel ? firstDel.strikerId : initialInningsState.currentStrikerId;
    const openingNonStrikerId = firstDel ? firstDel.nonStrikerId : initialInningsState.currentNonStrikerId;
    const openingBowlerId = firstDel ? firstDel.bowlerId : initialInningsState.currentBowlerId;

    const strikerName = initialInningsState.batters[openingStrikerId]?.name || 'Striker';
    const nonStrikerName = initialInningsState.batters[openingNonStrikerId]?.name || 'Non-Striker';
    const bowlerName = initialInningsState.bowlers[openingBowlerId]?.name || 'Bowler';

    // Reconstruct clean baseline state preserving opening player records
    const cleanState: InningsState = {
      ...initialInningsState,
      totalRuns: 0,
      totalWickets: 0,
      legalBalls: 0,
      isFreeHit: false,
      isCompleted: false,
      currentStrikerId: openingStrikerId,
      currentNonStrikerId: openingNonStrikerId,
      currentBowlerId: openingBowlerId,
      batters: {
        [openingStrikerId]: {
          playerId: openingStrikerId,
          name: strikerName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isOut: false,
          battingOrder: 1,
        },
        [openingNonStrikerId]: {
          playerId: openingNonStrikerId,
          name: nonStrikerName,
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
        batter1Id: openingStrikerId,
        batter1Name: strikerName,
        batter1Runs: 0,
        batter2Id: openingNonStrikerId,
        batter2Name: nonStrikerName,
        batter2Runs: 0,
        totalRuns: 0,
        balls: 0,
        isCurrent: true,
      },
    };

    // Replay deliveries
    let replayedState = cleanState;
    for (const del of deliveriesToReplay) {
      replayedState.currentBowlerId = del.bowlerId;
      let replayExtraRuns = del.runsExtras;
      if (del.extraType === 'WIDE') {
        replayExtraRuns = Math.max(0, del.runsExtras - rules.wideRuns);
      } else if (del.extraType === 'NO_BALL') {
        replayExtraRuns = Math.max(0, del.runsExtras - rules.noBallRuns);
      }

      const ballInput: BallInput = {
        runsBatter: del.runsBatter,
        extraType: del.extraType,
        extraRuns: replayExtraRuns,
        isWicket: del.isWicket,
        wicketType: del.wicketType,
        dismissedPlayerId: del.dismissedPlayerId,
        assistedPlayerId: del.assistedPlayerId,
        assistedPlayerName: del.assistedPlayerName,
        newBatterId: del.newBatterId,
        newBatterName: del.newBatterName,
        customCommentary: del.commentary,
      };
      replayedState = this.processBall(replayedState, ballInput, rules);
    }

    return replayedState;
  }

  /**
   * Generates dynamic cricket commentary for each delivery
   */
  private static generateBallCommentary(
    oversStr: string,
    bowlerName: string,
    strikerName: string,
    runsBatter: number,
    extraType: ExtraType,
    extraRuns: number,
    isWicket: boolean,
    wicketType?: WicketType
  ): string {
    const prefix = `${oversStr}: ${bowlerName} to ${strikerName}`;

    if (isWicket) {
      if (wicketType === 'BOWLED') {
        return `${prefix}, OUT! CLEAN BOWLED! Rattles the stumps in spectacular fashion!`;
      }
      if (wicketType === 'CAUGHT') {
        return `${prefix}, OUT! CAUGHT! Slices it straight into the hands of the fielder!`;
      }
      if (wicketType === 'LBW') {
        return `${prefix}, OUT! LBW! Trapped right in front of the middle stump!`;
      }
      if (wicketType === 'RUN_OUT') {
        return `${prefix}, OUT! RUN OUT! Direct hit and the batter is well short of the crease!`;
      }
      if (wicketType === 'STUMPED') {
        return `${prefix}, OUT! STUMPED! Dragged out of the crease and the bails are whipped off!`;
      }
      return `${prefix}, OUT! Wicket falls (${wicketType})!`;
    }

    if (extraType === 'WIDE') {
      return extraRuns > 1
        ? `${prefix}, Wide ball plus ${extraRuns - 1} extras down the leg side!`
        : `${prefix}, Wide ball, signaled by the umpire.`;
    }

    if (extraType === 'NO_BALL') {
      return runsBatter > 0
        ? `${prefix}, NO BALL and hit for ${runsBatter} runs! Free hit upcoming!`
        : `${prefix}, NO BALL called! Overstepping the popping crease.`;
    }

    if (extraType === 'BYE') {
      return `${prefix}, ${extraRuns} Bye(s) taken as the keeper misses the ball.`;
    }

    if (extraType === 'LEG_BYE') {
      return `${prefix}, ${extraRuns} Leg Bye(s) deflected off the pads.`;
    }

    if (runsBatter === 6) {
      return `${prefix}, SIX! MASSIVE HIT! Sent soaring deep into the stands!`;
    }
    if (runsBatter === 4) {
      return `${prefix}, FOUR! Cracking shot through the boundary gap! Pure timing!`;
    }
    if (runsBatter === 3) {
      return `${prefix}, 3 runs, superb running between the wickets!`;
    }
    if (runsBatter === 2) {
      return `${prefix}, 2 runs, nudged into the gap for a brisk couple.`;
    }
    if (runsBatter === 1) {
      return `${prefix}, 1 run, pushed into the cover region for a single.`;
    }

    return `${prefix}, No run, solid defensive play back to the bowler.`;
  }
}
