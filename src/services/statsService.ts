import { Match, PointsTableRow, Team, BatterStats, BowlerStats } from '../types';

export class StatsService {
  /**
   * Calculates points table for a tournament given its teams and completed matches
   */
  static calculatePointsTable(teams: Team[], matches: Match[]): PointsTableRow[] {
    const normalizeKey = (t: Team) => (t.name || t.id).trim().toLowerCase();
    const tableMap: Record<string, PointsTableRow> = {};

    const ensureTeamRow = (team: Team) => {
      const key = normalizeKey(team);
      if (!tableMap[key]) {
        tableMap[key] = {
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
      }
      return tableMap[key];
    };

    teams.forEach(ensureTeamRow);

    matches.forEach((match) => {
      if (match.status !== 'COMPLETED' && match.status !== 'TIED') return;

      const t1Row = ensureTeamRow(match.team1);
      const t2Row = ensureTeamRow(match.team2);

      t1Row.played += 1;
      t2Row.played += 1;

      if (match.winType === 'DRAW') {
        t1Row.noResult += 1;
        t2Row.noResult += 1;
        t1Row.points += 1;
        t2Row.points += 1;
      } else if (match.status === 'TIED' || match.winType === 'TIE') {
        t1Row.tied += 1;
        t2Row.tied += 1;
        t1Row.points += 1;
        t2Row.points += 1;
      } else if (match.winnerTeamId === match.team1.id) {
        t1Row.won += 1;
        t1Row.points += 2;
        t2Row.lost += 1;
      } else if (match.winnerTeamId === match.team2.id) {
        t2Row.won += 1;
        t2Row.points += 2;
        t1Row.lost += 1;
      }

      // Net Run Rate calculations (limited-overs formats only)
      if (match.format !== 'TEST' && match.innings.length >= 2) {
        const inn1 = match.innings[0];
        const inn2 = match.innings[1];
        const bpo = match.rules?.ballsPerOver || 6;

        // Team 1 batted first or second?
        const t1BattedFirst = inn1.battingTeamId === match.team1.id;
        const t1Inn = t1BattedFirst ? inn1 : inn2;
        const t2Inn = t1BattedFirst ? inn2 : inn1;

        const t1MaxWickets = t1Inn.maxWickets ?? 10;
        const t2MaxWickets = t2Inn.maxWickets ?? 10;

        // If team was all out, official rules count the full quota of overs
        const t1OversFaced =
          t1Inn.totalWickets >= t1MaxWickets ? t1Inn.totalOvers : t1Inn.legalBalls / bpo;
        const t2OversFaced =
          t2Inn.totalWickets >= t2MaxWickets ? t2Inn.totalOvers : t2Inn.legalBalls / bpo;

        t1Row.runsScored += t1Inn.totalRuns;
        t1Row.oversFaced += t1OversFaced;
        t1Row.runsConceded += t2Inn.totalRuns;
        t1Row.oversBowled += t2OversFaced;

        t2Row.runsScored += t2Inn.totalRuns;
        t2Row.oversFaced += t2OversFaced;
        t2Row.runsConceded += t1Inn.totalRuns;
        t2Row.oversBowled += t1OversFaced;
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
   * Aggregate top run scorers across matches (deduped cleanly without double-counting)
   */
  static getTopRunScorers(matches: Match[]): Array<BatterStats & { teamName: string; matches: number }> {
    const batterMap: Record<string, BatterStats & { teamName: string; matches: number }> = {};

    matches.forEach((match) => {
      const seenMatchBatters = new Set<string>();
      match.innings.forEach((inn) => {
        const team = inn.battingTeamId === match.team1.id ? match.team1 : match.team2;
        Object.values(inn.batters).forEach((b) => {
          if (b.balls === 0 && b.runs === 0 && !b.isOut) return;
          const key = `${b.name.trim().toLowerCase()}__${team.shortName.trim().toLowerCase()}`;
          if (!batterMap[key]) {
            batterMap[key] = {
              ...b,
              runs: 0,
              balls: 0,
              fours: 0,
              sixes: 0,
              strikeRate: 0,
              teamName: team.shortName,
              matches: 0,
            };
          }
          const existing = batterMap[key];
          existing.runs += b.runs;
          existing.balls += b.balls;
          existing.fours += b.fours;
          existing.sixes += b.sixes;
          if (!seenMatchBatters.has(key)) {
            existing.matches += 1;
            seenMatchBatters.add(key);
          }
          existing.strikeRate =
            existing.balls > 0
              ? Number(((existing.runs / existing.balls) * 100).toFixed(1))
              : 0;
        });
      });
    });

    return Object.values(batterMap)
      .sort((a, b) => b.runs - a.runs || b.strikeRate - a.strikeRate)
      .slice(0, 10);
  }

  /**
   * Aggregate top wicket takers across matches (deduped cleanly without double-counting)
   */
  static getTopWicketTakers(matches: Match[]): Array<BowlerStats & { teamName: string; matches: number }> {
    const bowlerMap: Record<string, BowlerStats & { teamName: string; matches: number }> = {};

    matches.forEach((match) => {
      const seenMatchBowlers = new Set<string>();
      const bpo = match.rules?.ballsPerOver || 6;
      match.innings.forEach((inn) => {
        const team = inn.bowlingTeamId === match.team1.id ? match.team1 : match.team2;
        Object.values(inn.bowlers).forEach((bowler) => {
          if (bowler.ballsBowled === 0 && bowler.runsConceded === 0 && bowler.wickets === 0) return;
          const key = `${bowler.name.trim().toLowerCase()}__${team.shortName.trim().toLowerCase()}`;
          if (!bowlerMap[key]) {
            bowlerMap[key] = {
              ...bowler,
              wickets: 0,
              ballsBowled: 0,
              runsConceded: 0,
              maidens: 0,
              overs: 0,
              economy: 0,
              teamName: team.shortName,
              matches: 0,
            };
          }
          const existing = bowlerMap[key];
          existing.wickets += bowler.wickets;
          existing.ballsBowled += bowler.ballsBowled;
          existing.runsConceded += bowler.runsConceded;
          existing.maidens += bowler.maidens;
          if (!seenMatchBowlers.has(key)) {
            existing.matches += 1;
            seenMatchBowlers.add(key);
          }
          const overs = Math.floor(existing.ballsBowled / bpo) + (existing.ballsBowled % bpo) / bpo;
          existing.overs = Number(`${Math.floor(existing.ballsBowled / bpo)}.${existing.ballsBowled % bpo}`);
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
