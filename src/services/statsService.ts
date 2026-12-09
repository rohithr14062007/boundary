import { Match, PointsTableRow, Team, BatterStats, BowlerStats } from '../types';

export class StatsService {
  /**
   * Calculates points table for a tournament given its teams and completed matches
   */
  static calculatePointsTable(teams: Team[], matches: Match[]): PointsTableRow[] {
    const tableMap: Record<string, PointsTableRow> = {};

    teams.forEach((team) => {
      tableMap[team.id] = {
        teamId: team.id,
        teamName: team.name,
        shortName: team.shortName,
        color: team.color,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        noResult: 0,
        points: 0,
        netRunRate: 0,
        runsScored: 0,
        oversFaced: 0,
        runsConceded: 0,
        oversBowled: 0,
      };
    });

    matches.forEach((match) => {
      if (match.status !== 'COMPLETED' && match.status !== 'TIED') return;

      const team1Id = match.team1.id;
      const team2Id = match.team2.id;

      if (!tableMap[team1Id] || !tableMap[team2Id]) return;

      tableMap[team1Id].played += 1;
      tableMap[team2Id].played += 1;

      if (match.winType === 'DRAW') {
        tableMap[team1Id].noResult += 1;
        tableMap[team2Id].noResult += 1;
        tableMap[team1Id].points += 1;
        tableMap[team2Id].points += 1;
      } else if (match.status === 'TIED' || match.winType === 'TIE') {
        tableMap[team1Id].tied += 1;
        tableMap[team2Id].tied += 1;
        tableMap[team1Id].points += 1;
        tableMap[team2Id].points += 1;
      } else if (match.winnerTeamId === team1Id) {
        tableMap[team1Id].won += 1;
        tableMap[team1Id].points += 2;
        tableMap[team2Id].lost += 1;
      } else if (match.winnerTeamId === team2Id) {
        tableMap[team2Id].won += 1;
        tableMap[team2Id].points += 2;
        tableMap[team1Id].lost += 1;
      }

      // Net Run Rate calculations (limited-overs formats only)
      if (match.format !== 'TEST' && match.innings.length >= 2) {
        const inn1 = match.innings[0];
        const inn2 = match.innings[1];
        const bpo = match.rules?.ballsPerOver || 6;

        // Team 1 batted first or second?
        const t1BattedFirst = inn1.battingTeamId === team1Id;
        const t1Inn = t1BattedFirst ? inn1 : inn2;
        const t2Inn = t1BattedFirst ? inn2 : inn1;

        const t1MaxWickets = t1Inn.maxWickets ?? 10;
        const t2MaxWickets = t2Inn.maxWickets ?? 10;

        // If team was all out, official rules count the full quota of overs
        const t1OversFaced =
          t1Inn.totalWickets >= t1MaxWickets ? t1Inn.totalOvers : t1Inn.legalBalls / bpo;
        const t2OversFaced =
          t2Inn.totalWickets >= t2MaxWickets ? t2Inn.totalOvers : t2Inn.legalBalls / bpo;

        tableMap[team1Id].runsScored += t1Inn.totalRuns;
        tableMap[team1Id].oversFaced += t1OversFaced;
        tableMap[team1Id].runsConceded += t2Inn.totalRuns;
        tableMap[team1Id].oversBowled += t2OversFaced;

        tableMap[team2Id].runsScored += t2Inn.totalRuns;
        tableMap[team2Id].oversFaced += t2OversFaced;
        tableMap[team2Id].runsConceded += t1Inn.totalRuns;
        tableMap[team2Id].oversBowled += t1OversFaced;
      }
    });

    // Compute NRR for each team
    return Object.values(tableMap)
      .map((row) => {
        const forRate = row.oversFaced > 0 ? row.runsScored / row.oversFaced : 0;
        const againstRate = row.oversBowled > 0 ? row.runsConceded / row.oversBowled : 0;
        const nrr = Number((forRate - againstRate).toFixed(3));
        return {
          ...row,
          netRunRate: isNaN(nrr) ? 0 : nrr,
        };
      })
      .sort((a, b) => {
        // Sort by Points descending, then NRR descending
        if (b.points !== a.points) return b.points - a.points;
        return b.netRunRate - a.netRunRate;
      });
  }

  /**
   * Aggregate top run scorers across matches
   */
  static getTopRunScorers(matches: Match[]): Array<BatterStats & { teamName: string; matches: number }> {
    const batterMap: Record<string, BatterStats & { teamName: string; matches: number }> = {};

    matches.forEach((match) => {
      match.innings.forEach((inn) => {
        const team = inn.battingTeamId === match.team1.id ? match.team1 : match.team2;
        Object.values(inn.batters).forEach((b) => {
          if (!batterMap[b.playerId]) {
            batterMap[b.playerId] = {
              ...b,
              teamName: team.shortName,
              matches: 0,
            };
          }
          const existing = batterMap[b.playerId];
          existing.runs += b.runs;
          existing.balls += b.balls;
          existing.fours += b.fours;
          existing.sixes += b.sixes;
          existing.matches += 1;
          existing.strikeRate =
            existing.balls > 0
              ? Number(((existing.runs / existing.balls) * 100).toFixed(1))
              : 0;
        });
      });
    });

    return Object.values(batterMap)
      .sort((a, b) => b.runs - a.runs)
      .slice(0, 10);
  }

  /**
   * Aggregate top wicket takers across matches
   */
  static getTopWicketTakers(matches: Match[]): Array<BowlerStats & { teamName: string; matches: number }> {
    const bowlerMap: Record<string, BowlerStats & { teamName: string; matches: number }> = {};

    matches.forEach((match) => {
      match.innings.forEach((inn) => {
        const team = inn.bowlingTeamId === match.team1.id ? match.team1 : match.team2;
        Object.values(inn.bowlers).forEach((bowler) => {
          if (!bowlerMap[bowler.playerId]) {
            bowlerMap[bowler.playerId] = {
              ...bowler,
              teamName: team.shortName,
              matches: 0,
            };
          }
          const existing = bowlerMap[bowler.playerId];
          existing.wickets += bowler.wickets;
          existing.ballsBowled += bowler.ballsBowled;
          existing.runsConceded += bowler.runsConceded;
          existing.maidens += bowler.maidens;
          existing.matches += 1;
          const overs = Math.floor(existing.ballsBowled / 6) + (existing.ballsBowled % 6) / 6;
          existing.overs = Number(`${Math.floor(existing.ballsBowled / 6)}.${existing.ballsBowled % 6}`);
          existing.economy =
            overs > 0 ? Number((existing.runsConceded / overs).toFixed(2)) : 0;
        });
      });
    });

    return Object.values(bowlerMap)
      .sort((a, b) => {
        if (b.wickets !== a.wickets) return b.wickets - a.wickets;
        return a.economy - b.economy;
      })
      .slice(0, 10);
  }
}
