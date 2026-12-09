import { Match, InningsState, BatterStats, BowlerStats } from '../types';
import { CricketScoringEngine } from '../scoring/scoringEngine';

export interface WinProbability {
  team1Pct: number;
  team2Pct: number;
  team1Name: string;
  team2Name: string;
  favoredTeamName: string;
  statusLabel: string;
}

export interface CareerTelemetry {
  totalMatches: number;
  totalRuns: number;
  totalWickets: number;
  totalSixes: number;
  totalFours: number;
  totalBalls: number;
}

export interface SeriesRecords {
  highestTotal?: { teamName: string; score: string; matchTitle: string };
  bestKnock?: { playerName: string; teamName: string; runs: number; balls: number };
  bestBowling?: { playerName: string; teamName: string; figures: string; economy: number };
  mostSixesKnock?: { playerName: string; teamName: string; sixes: number; runs: number };
}

export class TelemetryService {
  /**
   * Computes a dynamic live Win Probability & Momentum split based on
   * run rate, wickets in hand, remaining resources, and chase pressure.
   */
  static calculateWinProbability(match: Match, innings: InningsState): WinProbability {
    const t1 = match.team1;
    const t2 = match.team2;
    const bpo = match.rules?.ballsPerOver || 6;
    const maxWickets = innings.maxWickets ?? 10;

    if (match.status === 'COMPLETED' && match.winnerTeamId) {
      const t1Won = match.winnerTeamId === t1.id;
      return {
        team1Pct: t1Won ? 100 : 0,
        team2Pct: t1Won ? 0 : 100,
        team1Name: t1.shortName,
        team2Name: t2.shortName,
        favoredTeamName: t1Won ? t1.shortName : t2.shortName,
        statusLabel: 'RESULT LOCKED',
      };
    }

    if (match.status === 'TIED' || match.winType === 'DRAW') {
      return {
        team1Pct: 50,
        team2Pct: 50,
        team1Name: t1.shortName,
        team2Name: t2.shortName,
        favoredTeamName: 'EVEN',
        statusLabel: match.winType === 'DRAW' ? 'DRAWN' : 'SCORES LEVEL',
      };
    }

    const batIsTeam1 = innings.battingTeamId === t1.id;
    const wicketsInHandRatio = Math.max(0, maxWickets - innings.totalWickets) / Math.max(1, maxWickets);
    const crr = CricketScoringEngine.calculateCRR(innings.totalRuns, innings.legalBalls, bpo);

    let battingWinPct = 50;

    if (innings.targetRuns !== undefined && match.format !== 'TEST') {
      const runsNeeded = Math.max(0, innings.targetRuns - innings.totalRuns);
      const totalBalls = Math.max(1, innings.totalOvers * bpo);
      const remBalls = Math.max(0, totalBalls - innings.legalBalls);

      if (runsNeeded <= 0) {
        battingWinPct = 100;
      } else if (remBalls <= 0 || innings.totalWickets >= maxWickets) {
        battingWinPct = 0;
      } else {
        const rrr = (runsNeeded / remBalls) * bpo;
        const baseParRate = Math.max(4, innings.targetRuns / Math.max(1, innings.totalOvers));
        const rateDelta = baseParRate - rrr; // Positive means batting team is ahead of ask
        const raw = 50 + rateDelta * 7 + (wicketsInHandRatio - 0.5) * 32;
        battingWinPct = Math.round(Math.max(4, Math.min(96, raw)));
      }
    } else if (match.format === 'TEST') {
      const t1Total = match.innings
        .filter((i) => i.battingTeamId === t1.id)
        .reduce((s, i) => s + i.totalRuns, 0);
      const t2Total = match.innings
        .filter((i) => i.battingTeamId === t2.id)
        .reduce((s, i) => s + i.totalRuns, 0);
      const lead = batIsTeam1 ? t1Total - t2Total : t2Total - t1Total;
      const raw = 50 + lead * 0.14 + (wicketsInHandRatio - 0.5) * 18;
      battingWinPct = Math.round(Math.max(8, Math.min(92, raw)));
    } else {
      // 1st innings limited overs par estimator (~8 RPO T20, ~5.5 ODI, ~10 T10/100B)
      const formatPar =
        match.format === 'ODI'
          ? 5.6
          : match.format === 'T10' || match.format === '100BALL'
          ? 9.5
          : 8.0;
      const rateEdge = innings.legalBalls > 0 ? crr - formatPar : 0;
      const raw = 50 + rateEdge * 4.5 + (wicketsInHandRatio - 0.65) * 24;
      battingWinPct = Math.round(Math.max(12, Math.min(88, raw)));
    }

    const team1Pct = batIsTeam1 ? battingWinPct : 100 - battingWinPct;
    const team2Pct = 100 - team1Pct;
    const favoredTeamName =
      team1Pct === team2Pct ? 'EVEN' : team1Pct > team2Pct ? t1.shortName : t2.shortName;
    const marginPct = Math.abs(team1Pct - team2Pct);
    const statusLabel =
      marginPct <= 6 ? 'CONTEST EVEN' : `${favoredTeamName} MOMENTUM`;

    return {
      team1Pct,
      team2Pct,
      team1Name: t1.shortName,
      team2Name: t2.shortName,
      favoredTeamName,
      statusLabel,
    };
  }

  /**
   * Computes projected 1st-innings totals at CRR and benchmark run rates
   */
  static calculateProjectedScores(innings: InningsState, ballsPerOver = 6) {
    const oversBowled = CricketScoringEngine.decimalOvers(innings.legalBalls, ballsPerOver);
    const oversRemaining = Math.max(0, innings.totalOvers - oversBowled);
    const crr = CricketScoringEngine.calculateCRR(innings.totalRuns, innings.legalBalls, ballsPerOver);
    const atCrrRate = crr > 0 ? crr : 7.5;

    return {
      crr,
      atCrr: Math.round(innings.totalRuns + oversRemaining * atCrrRate),
      at8: Math.round(innings.totalRuns + oversRemaining * 8),
      at10: Math.round(innings.totalRuns + oversRemaining * 10),
      at12: Math.round(innings.totalRuns + oversRemaining * 12),
    };
  }

  /**
   * Aggregates global career telemetry across all saved matches
   */
  static getCareerTelemetry(matches: Match[]): CareerTelemetry {
    let totalRuns = 0;
    let totalWickets = 0;
    let totalSixes = 0;
    let totalFours = 0;
    let totalBalls = 0;

    matches.forEach((m) => {
      m.innings.forEach((inn) => {
        totalRuns += inn.totalRuns;
        totalWickets += inn.totalWickets;
        totalBalls += inn.legalBalls;
        Object.values(inn.batters).forEach((b) => {
          totalSixes += b.sixes;
          totalFours += b.fours;
        });
      });
    });

    return {
      totalMatches: matches.length,
      totalRuns,
      totalWickets,
      totalSixes,
      totalFours,
      totalBalls,
    };
  }

  /**
   * Finds tournament / series records for the Pulse Insights tab
   */
  static getSeriesRecords(matches: Match[]): SeriesRecords {
    let highestTotal: SeriesRecords['highestTotal'];
    let bestKnock: SeriesRecords['bestKnock'];
    let bestBowling: SeriesRecords['bestBowling'];
    let mostSixesKnock: SeriesRecords['mostSixesKnock'];

    let maxTeamRuns = -1;
    let maxBatterRuns = -1;
    let maxSixes = -1;
    let bestBowlerScore = -1; // wickets * 1000 - runsConceded

    matches.forEach((m) => {
      m.innings.forEach((inn) => {
        const batTeam = inn.battingTeamId === m.team1.id ? m.team1 : m.team2;
        const bowlTeam = inn.bowlingTeamId === m.team1.id ? m.team1 : m.team2;

        if (inn.totalRuns > maxTeamRuns && inn.legalBalls > 0) {
          maxTeamRuns = inn.totalRuns;
          highestTotal = {
            teamName: batTeam.name,
            score: `${inn.totalRuns}/${inn.totalWickets}`,
            matchTitle: m.title,
          };
        }

        Object.values(inn.batters).forEach((b: BatterStats) => {
          if (b.runs > maxBatterRuns && b.balls > 0) {
            maxBatterRuns = b.runs;
            bestKnock = {
              playerName: b.name,
              teamName: batTeam.shortName,
              runs: b.runs,
              balls: b.balls,
            };
          }
          if (b.sixes > maxSixes && b.sixes > 0) {
            maxSixes = b.sixes;
            mostSixesKnock = {
              playerName: b.name,
              teamName: batTeam.shortName,
              sixes: b.sixes,
              runs: b.runs,
            };
          }
        });

        Object.values(inn.bowlers).forEach((bw: BowlerStats) => {
          if (bw.ballsBowled === 0 && bw.wickets === 0) return;
          const rankScore = bw.wickets * 1000 - bw.runsConceded;
          if (rankScore > bestBowlerScore) {
            bestBowlerScore = rankScore;
            bestBowling = {
              playerName: bw.name,
              teamName: bowlTeam.shortName,
              figures: `${bw.wickets}/${bw.runsConceded}`,
              economy: bw.economy,
            };
          }
        });
      });
    });

    return {
      highestTotal,
      bestKnock,
      bestBowling,
      mostSixesKnock,
    };
  }
}
