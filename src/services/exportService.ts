import { Match, InningsState } from '../types';
import { CricketScoringEngine } from '../scoring/scoringEngine';
import { Share, Platform } from 'react-native';

export class ExportService {
  /**
   * Generates a clean, readable text summary of the match for sharing
   */
  static generateMatchSummaryText(match: Match): string {
    const lines: string[] = [];
    lines.push(`🏏 *BOUNDARY CRICKET SCORECARD* 🏏`);
    lines.push(`*${match.title}*`);
    if (match.tournamentName) lines.push(`Tournament: ${match.tournamentName}`);
    lines.push(`Format: ${match.format} (${match.totalOvers} overs)`);
    lines.push(`----------------------------------------`);

    match.innings.forEach((inn, idx) => {
      const batTeam = inn.battingTeamId === match.team1.id ? match.team1 : match.team2;
      const oversStr = CricketScoringEngine.formatOvers(inn.legalBalls);
      const crr = CricketScoringEngine.calculateCRR(inn.totalRuns, inn.legalBalls);

      lines.push(`\n*Innings ${idx + 1}: ${batTeam.name}*`);
      lines.push(`Score: *${inn.totalRuns}/${inn.totalWickets}* (${oversStr}/${inn.totalOvers} ov, CRR: ${crr})`);

      // Top 3 Batters
      const topBatters = Object.values(inn.batters)
        .sort((a, b) => b.runs - a.runs)
        .slice(0, 3);
      if (topBatters.length > 0) {
        lines.push(`Top Batters:`);
        topBatters.forEach((b) => {
          lines.push(` • ${b.name}: ${b.runs} (${b.balls}) [${b.fours}x4, ${b.sixes}x6, SR: ${b.strikeRate}]`);
        });
      }

      // Top 3 Bowlers
      const topBowlers = Object.values(inn.bowlers)
        .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)
        .slice(0, 3);
      if (topBowlers.length > 0) {
        lines.push(`Top Bowlers:`);
        topBowlers.forEach((b) => {
          lines.push(` • ${b.name}: ${b.overs}-${b.maidens}-${b.runsConceded}-${b.wickets} (Econ: ${b.economy})`);
        });
      }
    });

    lines.push(`----------------------------------------`);
    if (match.status === 'COMPLETED' && match.winnerTeamId) {
      const winner = match.winnerTeamId === match.team1.id ? match.team1.name : match.team2.name;
      const margin = match.winMargin ? ` by ${match.winMargin} ${match.winType?.toLowerCase()}` : '';
      lines.push(`🏆 *Result: ${winner} won${margin}!*`);
    } else if (match.status === 'TIED') {
      lines.push(`🤝 *Result: Match Tied!*`);
    } else {
      lines.push(`⚡ *Status: Match Live / In Progress*`);
    }
    lines.push(`\nScored live on BOUNDARY 📲`);

    return lines.join('\n');
  }

  /**
   * Share match scorecard via native sharing dialog
   */
  static async shareMatch(match: Match): Promise<void> {
    const message = this.generateMatchSummaryText(match);
    try {
      await Share.share({
        title: match.title,
        message,
      });
    } catch (error) {
      console.warn('[ExportService] Share error:', error);
    }
  }

  /**
   * Export match as JSON backup
   */
  static exportMatchJSON(match: Match): string {
    return JSON.stringify(match, null, 2);
  }

  /**
   * Import match from JSON backup
   */
  static importMatchJSON(jsonString: string): Match {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed.id || !parsed.team1 || !parsed.team2 || !parsed.innings) {
        throw new Error('Invalid match backup structure');
      }
      return parsed as Match;
    } catch (err: any) {
      throw new Error(`Failed to import match: ${err.message}`);
    }
  }

  /**
   * Generates a modern IPL-themed HTML document suitable for print or PDF conversion
   */
  static generateScorecardHTML(match: Match): string {
    const inn1 = match.innings[0];
    const inn2 = match.innings[1];

    const renderInningsTable = (inn: InningsState, title: string) => {
      const batters = Object.values(inn.batters).sort((a, b) => a.battingOrder - b.battingOrder);
      const bowlers = Object.values(inn.bowlers).sort((a, b) => b.wickets - a.wickets);
      const oversStr = CricketScoringEngine.formatOvers(inn.legalBalls);

      return `
        <div class="card">
          <div class="card-header">
            <h3>${title}</h3>
            <span class="badge">${inn.totalRuns}/${inn.totalWickets} (${oversStr} ov)</span>
          </div>

          <table>
            <thead>
              <tr>
                <th style="text-align:left;">Batter</th>
                <th>Dismissal</th>
                <th>R</th>
                <th>B</th>
                <th>4s</th>
                <th>6s</th>
                <th>SR</th>
              </tr>
            </thead>
            <tbody>
              ${batters
                .map(
                  (b) => `
                <tr>
                  <td style="text-align:left; font-weight:bold;">${b.name}</td>
                  <td style="color:#94a3b8; font-size:11px;">${b.dismissal || 'not out'}</td>
                  <td style="font-weight:bold; color:#b7f34a;">${b.runs}</td>
                  <td>${b.balls}</td>
                  <td>${b.fours}</td>
                  <td>${b.sixes}</td>
                  <td>${b.strikeRate}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>

          <div style="margin: 12px 0; font-size: 12px; color: #94a3b8;">
            <strong>Extras:</strong> ${inn.extras.total} (b ${inn.extras.byes}, lb ${inn.extras.legByes}, w ${inn.extras.wides}, nb ${inn.extras.noBalls})
          </div>

          <table>
            <thead>
              <tr>
                <th style="text-align:left;">Bowler</th>
                <th>O</th>
                <th>M</th>
                <th>R</th>
                <th>W</th>
                <th>Econ</th>
              </tr>
            </thead>
            <tbody>
              ${bowlers
                .map(
                  (bw) => `
                <tr>
                  <td style="text-align:left; font-weight:bold;">${bw.name}</td>
                  <td>${bw.overs}</td>
                  <td>${bw.maidens}</td>
                  <td>${bw.runsConceded}</td>
                  <td style="font-weight:bold; color:#ef4444;">${bw.wickets}</td>
                  <td>${bw.economy}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    };

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>${match.title} - BOUNDARY Scorecard</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #10151f;
            color: #ffffff;
            margin: 0;
            padding: 24px;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #2e3a4e;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }
          .brand {
            color: #b7f34a;
            font-size: 24px;
            font-weight: 900;
            letter-spacing: 2px;
          }
          .title {
            font-size: 20px;
            font-weight: bold;
            margin-top: 6px;
          }
          .subtitle {
            color: #94a3b8;
            font-size: 13px;
            margin-top: 4px;
          }
          .card {
            background: #202938;
            border: 1px solid #2e3a4e;
            border-radius: 12px;
            padding: 16px;
            margin-bottom: 24px;
          }
          .card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid #2e3a4e;
            padding-bottom: 8px;
            margin-bottom: 12px;
          }
          .card-header h3 {
            margin: 0;
            font-size: 16px;
            color: #b7f34a;
          }
          .badge {
            background: #10151f;
            padding: 4px 10px;
            border-radius: 8px;
            font-weight: bold;
            border: 1px solid #2e3a4e;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
          }
          th {
            background: #18202f;
            color: #94a3b8;
            padding: 8px;
            text-align: center;
          }
          td {
            padding: 8px;
            border-bottom: 1px solid #18202f;
            text-align: center;
          }
          .footer {
            text-align: center;
            color: #64748b;
            font-size: 11px;
            margin-top: 24px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">BOUNDARY</div>
          <div class="title">${match.title}</div>
          <div class="subtitle">${match.format} • ${match.totalOvers} Overs • Toss won by ${match.tossWinnerTeamId === match.team1.id ? match.team1.name : match.team2.name}</div>
        </div>

        ${inn1 ? renderInningsTable(inn1, `1st Innings: ${match.team1.name}`) : ''}
        ${inn2 ? renderInningsTable(inn2, `2nd Innings: ${match.team2.name}`) : ''}

        <div class="footer">
          Generated with BOUNDARY Cricket Mobile Scorecard • ${new Date().toLocaleDateString()}
        </div>
      </body>
      </html>
    `;
  }
}
