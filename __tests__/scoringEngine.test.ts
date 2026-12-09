import { CricketScoringEngine, BallInput } from '../src/scoring/scoringEngine';
import { InningsState, MatchRules, Match } from '../src/types';
import { StatsService } from '../src/services/statsService';
import { ExportService } from '../src/services/exportService';
import { TelemetryService } from '../src/services/telemetryService';
import { DEMO_TEAMS, createSampleLiveMatch } from '../src/services/demoData';

describe('CricketScoringEngine Unit Tests', () => {
  const defaultRules: MatchRules = {
    wideRuns: 1,
    noBallRuns: 1,
    freeHitOnNoBall: true,
    maxOversPerBowler: 4,
    ballsPerOver: 6,
  };

  const createInitialState = (): InningsState => ({
    id: 'inn_1',
    matchId: 'match_1',
    inningsNumber: 1,
    battingTeamId: 'team_csk',
    bowlingTeamId: 'team_mi',
    totalRuns: 0,
    totalWickets: 0,
    legalBalls: 0,
    totalOvers: 20,
    isCompleted: false,
    currentStrikerId: 'p_ruturaj',
    currentNonStrikerId: 'p_conway',
    currentBowlerId: 'p_bumrah',
    batters: {
      p_ruturaj: {
        playerId: 'p_ruturaj',
        name: 'Ruturaj Gaikwad',
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        battingOrder: 1,
      },
      p_conway: {
        playerId: 'p_conway',
        name: 'Devon Conway',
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
      p_bumrah: {
        playerId: 'p_bumrah',
        name: 'Jasprit Bumrah',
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
      batter1Id: 'p_ruturaj',
      batter1Name: 'Ruturaj Gaikwad',
      batter1Runs: 0,
      batter2Id: 'p_conway',
      batter2Name: 'Devon Conway',
      batter2Runs: 0,
      totalRuns: 0,
      balls: 0,
      isCurrent: true,
    },
  });

  test('Dot ball: 0 runs, 1 legal ball, bowler dot incremented, striker faces ball', () => {
    const state = createInitialState();
    const input: BallInput = {
      runsBatter: 0,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: false,
    };

    const nextState = CricketScoringEngine.processBall(state, input, defaultRules);

    expect(nextState.totalRuns).toBe(0);
    expect(nextState.legalBalls).toBe(1);
    expect(nextState.batters['p_ruturaj'].runs).toBe(0);
    expect(nextState.batters['p_ruturaj'].balls).toBe(1);
    expect(nextState.bowlers['p_bumrah'].ballsBowled).toBe(1);
    expect(nextState.bowlers['p_bumrah'].dots).toBe(1);
    expect(nextState.bowlers['p_bumrah'].runsConceded).toBe(0);
    expect(nextState.currentStrikerId).toBe('p_ruturaj');
  });

  test('Single run: strike rotation to non-striker', () => {
    const state = createInitialState();
    const input: BallInput = {
      runsBatter: 1,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: false,
    };

    const nextState = CricketScoringEngine.processBall(state, input, defaultRules);

    expect(nextState.totalRuns).toBe(1);
    expect(nextState.legalBalls).toBe(1);
    expect(nextState.batters['p_ruturaj'].runs).toBe(1);
    expect(nextState.batters['p_ruturaj'].strikeRate).toBe(100);
    expect(nextState.currentStrikerId).toBe('p_conway');
    expect(nextState.currentNonStrikerId).toBe('p_ruturaj');
  });

  test('Four and Six: no strike rotation, boundaries tracked', () => {
    let state = createInitialState();
    
    // Four
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 4,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);

    expect(state.totalRuns).toBe(4);
    expect(state.batters['p_ruturaj'].fours).toBe(1);
    expect(state.currentStrikerId).toBe('p_ruturaj');

    // Six
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 6,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);

    expect(state.totalRuns).toBe(10);
    expect(state.batters['p_ruturaj'].sixes).toBe(1);
    expect(state.batters['p_ruturaj'].runs).toBe(10);
    expect(state.currentStrikerId).toBe('p_ruturaj');
  });

  test('Wide delivery: does not increment legal ball, adds wide extra, no strike change', () => {
    const state = createInitialState();
    const nextState = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'WIDE',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);

    expect(nextState.totalRuns).toBe(1);
    expect(nextState.legalBalls).toBe(0);
    expect(nextState.extras.wides).toBe(1);
    expect(nextState.extras.total).toBe(1);
    expect(nextState.batters['p_ruturaj'].balls).toBe(0);
    expect(nextState.bowlers['p_bumrah'].runsConceded).toBe(1);
    expect(nextState.currentStrikerId).toBe('p_ruturaj');
  });

  test('No ball with 2 runs off bat: 3 total runs, no legal ball, striker stays', () => {
    const state = createInitialState();
    const nextState = CricketScoringEngine.processBall(state, {
      runsBatter: 2,
      extraType: 'NO_BALL',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);

    expect(nextState.totalRuns).toBe(3);
    expect(nextState.legalBalls).toBe(0);
    expect(nextState.batters['p_ruturaj'].runs).toBe(2);
    expect(nextState.extras.noBalls).toBe(1);
    expect(nextState.bowlers['p_bumrah'].runsConceded).toBe(3);
    expect(nextState.currentStrikerId).toBe('p_ruturaj');
  });

  test('Leg Byes: 1 leg-bye counts as legal ball, rotates strike, not credited to batter or bowler', () => {
    const state = createInitialState();
    const nextState = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'LEG_BYE',
      extraRuns: 1,
      isWicket: false,
    }, defaultRules);

    expect(nextState.totalRuns).toBe(1);
    expect(nextState.legalBalls).toBe(1);
    expect(nextState.batters['p_ruturaj'].runs).toBe(0);
    expect(nextState.extras.legByes).toBe(1);
    expect(nextState.bowlers['p_bumrah'].runsConceded).toBe(0);
    expect(nextState.currentStrikerId).toBe('p_conway');
  });

  test('Run Out: Non-striker dismissed on run out, wicket recorded without crediting bowler', () => {
    const state = createInitialState();
    const nextState = CricketScoringEngine.processBall(state, {
      runsBatter: 0, // 0 completed runs, direct hit
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: true,
      wicketType: 'RUN_OUT',
      dismissedPlayerId: 'p_conway',
      newBatterId: 'p_dube',
      newBatterName: 'Shivam Dube',
    }, defaultRules);

    expect(nextState.totalRuns).toBe(0);
    expect(nextState.totalWickets).toBe(1);
    expect(nextState.batters['p_conway'].isOut).toBe(true);
    expect(nextState.bowlers['p_bumrah'].wickets).toBe(0); // Run out is NOT bowler wicket
    expect(nextState.currentNonStrikerId).toBe('p_dube');
    expect(nextState.currentStrikerId).toBe('p_ruturaj');
  });

  test('All-out condition (10 wickets down): ends innings automatically', () => {
    let state = createInitialState();
    state.totalWickets = 9; // 9 down

    state = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: true,
      wicketType: 'BOWLED',
      dismissedPlayerId: 'p_ruturaj',
    }, defaultRules);

    expect(state.totalWickets).toBe(10);
    expect(state.isCompleted).toBe(true);
  });

  test('Overs completion (e.g. 5 overs limit): ends innings automatically', () => {
    let state = createInitialState();
    state.totalOvers = 1; // 1 over match (6 balls)

    for (let i = 0; i < 6; i++) {
      state = CricketScoringEngine.processBall(state, {
        runsBatter: 1,
        extraType: 'NONE',
        extraRuns: 0,
        isWicket: false,
      }, defaultRules);
    }

    expect(state.legalBalls).toBe(6);
    expect(state.isCompleted).toBe(true);
  });

  test('Undo last delivery restores previous exact state', () => {
    let state = createInitialState();
    
    // Ball 1: 4 runs
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 4,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);

    // Ball 2: 1 run (strike rotates)
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 1,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);

    expect(state.totalRuns).toBe(5);
    expect(state.currentStrikerId).toBe('p_conway');

    // Undo Ball 2
    state = CricketScoringEngine.undoLastDelivery(state, defaultRules);

    expect(state.totalRuns).toBe(4);
    expect(state.legalBalls).toBe(1);
    expect(state.currentStrikerId).toBe('p_ruturaj');
    expect(state.batters['p_ruturaj'].runs).toBe(4);
  });

  test('T20I Free Hit: No-Ball activates Free Hit, Wide preserves it, Bowled is rejected, Run Out allowed, legal ball clears it', () => {
    let state = createInitialState();

    // No ball + 4 off bat
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 4,
      extraType: 'NO_BALL',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);

    expect(state.totalRuns).toBe(5);
    expect(state.batters['p_ruturaj'].runs).toBe(4);
    expect(state.extras.noBalls).toBe(1);
    expect(state.bowlers['p_bumrah'].runsConceded).toBe(5);
    expect(state.isFreeHit).toBe(true);

    // Wide on Free Hit carries Free Hit over
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'WIDE',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);
    expect(state.isFreeHit).toBe(true);

    // Attempting Bowled on Free Hit throws error
    expect(() =>
      CricketScoringEngine.processBall(state, {
        runsBatter: 0,
        extraType: 'NONE',
        extraRuns: 0,
        isWicket: true,
        wicketType: 'BOWLED',
        dismissedPlayerId: 'p_ruturaj',
      }, defaultRules)
    ).toThrow(/Free Hit active/);

    // Run Out on Free Hit IS allowed and clears Free Hit
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 1,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: true,
      wicketType: 'RUN_OUT',
      dismissedPlayerId: 'p_conway',
      newBatterId: 'p_dube',
      newBatterName: 'Shivam Dube',
    }, defaultRules);
    expect(state.totalWickets).toBe(1);
    expect(state.isFreeHit).toBe(false);
  });

  test('T20I Wide with extra runs rotates strike on odd physical runs', () => {
    let state = createInitialState();

    // Wide + 1 extra run (batters crossed -> 2 wides total)
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'WIDE',
      extraRuns: 1,
      isWicket: false,
    }, defaultRules);

    expect(state.totalRuns).toBe(2);
    expect(state.extras.wides).toBe(2);
    expect(state.currentStrikerId).toBe('p_conway');
  });

  test('T20I Retired Hurt does not count as a team wicket or FOW', () => {
    let state = createInitialState();

    state = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: true,
      wicketType: 'RETIRED_HURT',
      dismissedPlayerId: 'p_ruturaj',
      newBatterId: 'p_dube',
      newBatterName: 'Shivam Dube',
    }, defaultRules);

    expect(state.totalWickets).toBe(0);
    expect(state.fallOfWickets.length).toBe(0);
    expect(state.batters['p_ruturaj'].isOut).toBe(false);
    expect(state.batters['p_ruturaj'].dismissal).toBe('retired hurt');
    expect(state.currentStrikerId).toBe('p_dube');
  });

  test('Custom squad size maxWickets ends innings when all out', () => {
    let state = createInitialState();
    state.maxWickets = 6; // 7-player custom team
    state.totalWickets = 5;

    state = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: true,
      wicketType: 'BOWLED',
      dismissedPlayerId: 'p_ruturaj',
    }, defaultRules);

    expect(state.totalWickets).toBe(6);
    expect(state.isCompleted).toBe(true);
  });

  test('Undo after Wide and Wicket accurately restores exact stats without double-counting', () => {
    let state = createInitialState();

    // Ball 1: Wide
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'WIDE',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);

    // Ball 2: Wicket
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: true,
      wicketType: 'CAUGHT',
      dismissedPlayerId: 'p_ruturaj',
      newBatterId: 'p_dube',
      newBatterName: 'Shivam Dube',
    }, defaultRules);

    // Ball 3: 6 runs by Dube
    state = CricketScoringEngine.processBall(state, {
      runsBatter: 6,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: false,
    }, defaultRules);

    expect(state.totalRuns).toBe(7);
    expect(state.totalWickets).toBe(1);
    expect(state.currentStrikerId).toBe('p_dube');

    // Undo Ball 3 -> should still have 1 wide, 1 wicket, Dube on strike with 0 runs
    state = CricketScoringEngine.undoLastDelivery(state, defaultRules);
    expect(state.totalRuns).toBe(1);
    expect(state.extras.wides).toBe(1);
    expect(state.totalWickets).toBe(1);
    expect(state.currentStrikerId).toBe('p_dube');
    expect(state.batters['p_dube'].runs).toBe(0);
  });

  test('Stumped off Wide: adds wide, does not count legal ball, credits bowler wicket', () => {
    let state = createInitialState();

    state = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'WIDE',
      extraRuns: 0,
      isWicket: true,
      wicketType: 'STUMPED',
      dismissedPlayerId: 'p_ruturaj',
      newBatterId: 'p_dube',
      newBatterName: 'Shivam Dube',
    }, defaultRules);

    expect(state.totalRuns).toBe(1);
    expect(state.totalWickets).toBe(1);
    expect(state.legalBalls).toBe(0);
    expect(state.extras.wides).toBe(1);
    expect(state.bowlers['p_bumrah'].wickets).toBe(1);
    expect(state.batters['p_ruturaj'].balls).toBe(0);
    expect(state.currentStrikerId).toBe('p_dube');
  });

  test('Penalty Runs (+5): adds 5 penalty runs without legal ball or bowler charge', () => {
    let state = createInitialState();

    state = CricketScoringEngine.processBall(state, {
      runsBatter: 0,
      extraType: 'PENALTY',
      extraRuns: 5,
      isWicket: false,
    }, defaultRules);

    expect(state.totalRuns).toBe(5);
    expect(state.extras.penalties).toBe(5);
    expect(state.legalBalls).toBe(0);
    expect(state.bowlers['p_bumrah'].runsConceded).toBe(0);
  });

  test('Points Table & NRR calculation', () => {
    const sampleMatch = createSampleLiveMatch();
    sampleMatch.status = 'COMPLETED';
    sampleMatch.winnerTeamId = sampleMatch.team1.id;

    const table = StatsService.calculatePointsTable(DEMO_TEAMS, [sampleMatch]);
    expect(table.length).toBe(DEMO_TEAMS.length);
    const cskRow = table.find((r) => r.teamId === 'team_csk');
    expect(cskRow?.played).toBe(1);
    expect(cskRow?.won).toBe(1);
    expect(cskRow?.points).toBe(2);
  });

  test('Export & Import match JSON backup integrity', () => {
    const sampleMatch = createSampleLiveMatch();
    const jsonStr = ExportService.exportMatchJSON(sampleMatch);
    expect(typeof jsonStr).toBe('string');

    const imported = ExportService.importMatchJSON(jsonStr);
    expect(imported.id).toBe(sampleMatch.id);
    expect(imported.title).toBe(sampleMatch.title);
    expect(imported.team1.name).toBe(sampleMatch.team1.name);
  });

  test('Fielder name recorded cleanly on Caught, Stumped & Run Out dismissals and undo', () => {
    let state = createInitialState();

    state = CricketScoringEngine.processBall(
      state,
      {
        runsBatter: 0,
        extraType: 'NONE',
        extraRuns: 0,
        isWicket: true,
        wicketType: 'CAUGHT',
        dismissedPlayerId: 'p_ruturaj',
        assistedPlayerId: 'p_jadeja',
        assistedPlayerName: 'R. Jadeja',
        newBatterId: 'p_dube',
        newBatterName: 'Shivam Dube',
      },
      defaultRules
    );

    expect(state.batters['p_ruturaj'].dismissal).toBe('c R. Jadeja b Jasprit Bumrah');
    expect(state.deliveries[0].assistedPlayerName).toBe('R. Jadeja');

    // Second ball: run out with fielder name, then undo restores previous dismissal cleanly
    state = CricketScoringEngine.processBall(
      state,
      {
        runsBatter: 1,
        extraType: 'NONE',
        extraRuns: 0,
        isWicket: true,
        wicketType: 'RUN_OUT',
        dismissedPlayerId: 'p_dube',
        assistedPlayerId: 'p_surya',
        assistedPlayerName: 'S. Yadav',
        newBatterId: 'p_dhoni',
        newBatterName: 'MS Dhoni',
      },
      defaultRules
    );
    expect(state.batters['p_dube'].dismissal).toBe('run out (S. Yadav)');

    const undone = CricketScoringEngine.undoLastDelivery(state, defaultRules);
    expect(undone.totalWickets).toBe(1);
    expect(undone.batters['p_ruturaj'].dismissal).toBe('c R. Jadeja b Jasprit Bumrah');
  });

  test('No-Ball + Bye splits penalty to noBalls and extra runs to byes', () => {
    let state = createInitialState();

    state = CricketScoringEngine.processBall(
      state,
      {
        runsBatter: 0,
        extraType: 'NO_BALL',
        extraRuns: 2, // 2 byes taken off a no-ball
        isWicket: false,
      },
      defaultRules
    );

    expect(state.totalRuns).toBe(3);
    expect(state.extras.noBalls).toBe(1);
    expect(state.extras.byes).toBe(2);
    expect(state.bowlers['p_bumrah'].runsConceded).toBe(1); // Only NB penalty charged to bowler
    expect(state.legalBalls).toBe(0);
    expect(state.isFreeHit).toBe(true);
  });

  test('100-Ball mode (ballsPerOver = 5): completes set after 5 legal balls and rotates strike', () => {
    const hundredRules: MatchRules = {
      ...defaultRules,
      ballsPerOver: 5,
      maxOversPerBowler: 4,
    };
    let state = { ...createInitialState(), totalOvers: 20 };

    for (let i = 0; i < 5; i++) {
      state = CricketScoringEngine.processBall(
        state,
        { runsBatter: 0, extraType: 'NONE', extraRuns: 0, isWicket: false },
        hundredRules
      );
    }

    expect(state.legalBalls).toBe(5);
    expect(CricketScoringEngine.formatOvers(state.legalBalls, 5)).toBe('1.0');
    expect(state.bowlers['p_bumrah'].maidens).toBe(1);
    // Strike swapped at end of 5-ball set
    expect(state.currentStrikerId).toBe('p_conway');
  });

  test('StatsService NRR handles custom maxWickets all-out and Test Draws safely', () => {
    const m = createSampleLiveMatch();
    m.status = 'COMPLETED';
    m.winnerTeamId = m.team1.id;
    m.innings[0].maxWickets = 6;
    m.innings[0].totalWickets = 6;
    m.innings[0].legalBalls = 30; // 5 overs bowled out out of 20 -> full 20 overs for NRR

    const drawTest: Match = {
      ...createSampleLiveMatch(),
      id: 'test_draw_1',
      format: 'TEST',
      status: 'COMPLETED',
      winType: 'DRAW',
      winnerTeamId: undefined,
    };

    const table = StatsService.calculatePointsTable(DEMO_TEAMS, [m, drawTest]);
    const cskRow = table.find((r) => r.teamId === m.team1.id);
    const miRow = table.find((r) => r.teamId === m.team2.id);
    expect(cskRow?.played).toBe(2);
    expect(cskRow?.points).toBe(3); // 2 for win + 1 for draw
    expect(miRow?.points).toBe(1); // 0 + 1 for draw
    expect(cskRow?.oversFaced).toBe(20); // All-out counts full 20 overs, not 5
  });

  test('StatsService leaders aggregate exact runs and wickets without 2x double counting', () => {
    const m = createSampleLiveMatch();
    const scorers = StatsService.getTopRunScorers([m]);
    const topBatter = Object.values(m.innings[0].batters)[0];
    const foundBatter = scorers.find((s) => s.name === topBatter.name);
    expect(foundBatter?.runs).toBe(topBatter.runs);
    expect(foundBatter?.balls).toBe(topBatter.balls);
    expect(foundBatter?.matches).toBe(1);

    const bowlers = StatsService.getTopWicketTakers([m]);
    const topBowler = Object.values(m.innings[0].bowlers)[0];
    const foundBowler = bowlers.find((bw) => bw.name === topBowler.name);
    expect(foundBowler?.wickets).toBe(topBowler.wickets);
    expect(foundBowler?.ballsBowled).toBe(topBowler.ballsBowled);
    expect(foundBowler?.matches).toBe(1);
  });

  test('TelemetryService Win Probability, Projected Scores, Career & Series Records', () => {
    const m = createSampleLiveMatch();
    const wp = TelemetryService.calculateWinProbability(m, m.innings[m.currentInningsIndex]);
    expect(wp.team1Pct + wp.team2Pct).toBe(100);
    expect(wp.team1Pct).toBeGreaterThan(0);
    expect(wp.team2Pct).toBeGreaterThan(0);

    const proj = TelemetryService.calculateProjectedScores(m.innings[0], 6);
    expect(proj.at10).toBeGreaterThanOrEqual(proj.at8);

    const career = TelemetryService.getCareerTelemetry([m]);
    expect(career.totalMatches).toBe(1);
    expect(career.totalRuns).toBeGreaterThan(0);

    const records = TelemetryService.getSeriesRecords([m]);
    expect(records.highestTotal).toBeDefined();
    expect(records.bestKnock).toBeDefined();
  });
});
