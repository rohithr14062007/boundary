# 🏏 BOUNDARY — Custom Cricket Scorecard Mobile App

**BOUNDARY** is a mobile cricket scoring application built with **React Native (Expo)**, **TypeScript**, **SQLite**, and optional **Supabase Cloud Sync**. It features an IPL-inspired dark theme (`#10151F`), high-contrast electric lime green accents (`#B7F34A`), and an MCC-compliant ball-by-ball cricket scoring engine with full offline support.

---

## 🌟 Key Features

### 1. ⚡ Professional IPL-Inspired Interface
- **Dark Navy Background**: `#10151F` with Card background `#202938` and Electric Lime `#B7F34A` primary accent.
- **Large Live Scoreboard**: Giant live score display (`198/4`), real-time Current Run Rate (CRR), Required Run Rate (RRR), and over-by-over ball timeline.
- **One-Handed Touch Scoring Keypad**: Ergonomic quick-touch buttons for 0 (Dot), 1, 2, 3, 4 (Four), 6 (Six), OUT (Wicket), Wide, No-ball, Byes, Leg-byes, and Undo.
- **Bottom Navigation**: Home, Matches, Tournaments & Stats, and Settings.

### 2. 🎯 Complete Cricket Rule Engine
- **MCC Scoring Rules**: Accurately handles legal and illegal deliveries (Wides & No-Balls do not count toward bowler over ball counts; byes/leg-byes do not charge the bowler).
- **Strike Rotation**: Automatic strike rotation on odd runs (1, 3) and after completion of each 6-ball over.
- **Bowler Constraints**: Enforces cricket rules prohibiting consecutive overs by the same bowler and prompts for bowler changes after every over.
- **Wicket Engine**: Supports Bowled, Caught, LBW, Run-out, Stumped, Hit Wicket, and Retired Hurt, complete with fielder credit and incoming batter selection.
- **Safe Undo & Manual Scoring Mode**: Undo last delivery restores previous exact match state; Manual mode enables editing runs, wickets, overs, and individual player stats with discrepancy validation.
- **Innings Breaks & Target Chases**: Calculates target runs, remaining balls, required run rate, and detects all-out or overs limit completions.
- **Results & Super Over**: Declares winners by runs, wickets, or ties, and includes Player of the Match (POM) selector.

### 3. 💾 Offline-First Storage with SQLite
- Relational local database powered by `expo-sqlite` storing:
  - `matches` (format, overs, rules, teams, toss, winners)
  - `innings` (batters, bowlers, extras, fall of wickets, partnerships)
  - `deliveries` (chronological ball-by-ball history with commentary)
  - `tournaments` & `sync_queue`
- Restores unfinished live matches immediately upon application restart without data loss.

### 4. 🏆 Tournaments & Statistics Engine
- **Points Table**: Wins, losses, ties, points, and Net Run Rate (NRR) calculation following official tournament rules (including all-out full overs allocation).
- **Orange Cap & Purple Cap**: Real-time leaderboards tracking top run scorers and top wicket takers across tournament matches.

### 5. ☁️ Optional Supabase Cloud Sync
- Environment-configured cloud backup and sync via Supabase.
- Full SQL schema and Row Level Security (RLS) policies provided in `supabase_schema.sql`.
- Completely functional offline without cloud credentials.

### 6. 📤 Export & Sharing
- Share formatted WhatsApp / social match scorecard text summaries with one click.
- Export and import match JSON backups for archival and cross-device restoration.
- Export print-ready IPL-themed HTML scorecards.

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v20+ recommended)
- Android / iOS device with the **Expo Go** app installed, or an Android Emulator / iOS Simulator.

### 1. Install Dependencies
```bash
npm install --legacy-peer-deps
```

### 2. Run Unit Tests
Verify the cricket scoring engine, strike rotation, NRR, and undo mechanics:
```bash
npm test
```

### 3. TypeScript Validation
Verify zero compile-time errors:
```bash
npm run typecheck
```

### 4. Launch the App
Start the Expo development server:
```bash
npx expo start
```
- **Android**: Scan the displayed QR code with the **Expo Go** app on your Android device, or press `a` to open in an Android Emulator.
- **iOS**: Scan the QR code with the iOS Camera app to launch in Expo Go, or press `i` for iOS Simulator.
- **Web**: Press `w` to run directly in your browser.

---

## ☁️ Supabase Cloud Setup (Optional)

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase SQL Editor, run the script provided in `supabase_schema.sql` to create the tables, indexes, and RLS policies.
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Fill in your project URL and public Anon key:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
5. Restart your Expo server. The app header will automatically display the `Online` sync indicator.

---

## 📱 Generating an Android APK

To build a standalone production Android APK using Expo Application Services (EAS):

1. Install EAS CLI:
   ```bash
   npm install -g eas-cli
   ```
2. Log in to your Expo account:
   ```bash
   eas login
   ```
3. Configure the build:
   ```bash
   eas build:configure
   ```
4. Build the Android APK:
   ```bash
   eas build --platform android --profile preview
   ```
5. Download and install the APK on your Android device.

---

## 📁 Project Structure

```
Scorecard/
├── __mocks__/                 # React Native test mocks
├── __tests__/                 # Jest tests for scoring engine, NRR & persistence
│   └── scoringEngine.test.ts
├── assets/                    # App icons, splash screens, favicon
├── src/
│   ├── components/            # UI Components
│   │   ├── Header.tsx         # Brand header & sync status badge
│   │   ├── ScoreBanner.tsx    # Big live score, recent balls & active players
│   │   ├── ScoringKeypad.tsx  # Ergonomic one-handed touch keypad
│   │   ├── WicketModal.tsx    # Dismissal types, assists & incoming batter
│   │   ├── ManualScoreModal.tsx # Manual score correction & validation
│   │   ├── BowlerChangeModal.tsx# Bowler rotation & consecutive over restriction
│   │   ├── InningsBreakModal.tsx# Chase target & 2nd innings opener setup
│   │   └── MatchResultModal.tsx # Winner banner, POM selection & Super Over
│   ├── constants/
│   │   └── theme.ts           # IPL dark color palette, spacing & typography
│   ├── database/              # SQLite persistence
│   │   ├── schema.ts          # Relational SQLite DDL
│   │   └── database.ts        # Database service with full query methods
│   ├── scoring/               # Pure scoring engine
│   │   └── scoringEngine.ts   # Legal balls, overs, strike rotation & undo
│   ├── screens/               # Main screens
│   │   ├── HomeScreen.tsx     # Dashboard, recent matches & tournament carousel
│   │   ├── NewMatchScreen.tsx # 3-Step Match setup wizard
│   │   ├── LiveScoringScreen.tsx # Dedicated live match scoring
│   │   ├── ScorecardDetailScreen.tsx # Full batting/bowling/FOW/partnership scorecard
│   │   ├── TournamentsScreen.tsx # Points table, Orange/Purple Cap leaders
│   │   └── SettingsScreen.tsx # App preferences, backup/restore & cloud status
│   ├── services/
│   │   ├── demoData.ts        # Pre-populated IPL-inspired teams & sample match
│   │   ├── exportService.ts   # Text summary sharing, JSON & HTML scorecards
│   │   ├── statsService.ts    # Points table, NRR, top run/wicket aggregations
│   │   └── supabase.ts        # Supabase client & sync routines
│   └── types/
│       └── index.ts           # TypeScript models and domain types
├── App.tsx                    # Root component with tab navigation
├── app.json                   # Expo manifest configuration
├── babel.config.js            # Babel configuration
├── jest.config.js             # Jest test runner configuration
├── package.json               # Dependencies and scripts
├── supabase_schema.sql        # Supabase cloud schema and RLS policies
└── tsconfig.json              # TypeScript configuration
```

---

## 🏏 Completed Feature Matrix

| Feature | Status | Notes |
|---|---|---|
| **IPL-Inspired Dark UI** | ✅ Completed | Dark navy `#10151F`, `#202938` cards, `#B7F34A` lime accent |
| **Pure Cricket Scoring Engine** | ✅ Completed | Wides, No-balls, Byes, Leg-byes, Strike Rotation, Maidens |
| **All Dismissal Types** | ✅ Completed | Caught, Bowled, LBW, Run-out, Stumped, Hit Wicket, Retired Hurt |
| **Undo Last Delivery** | ✅ Completed | Safe replay from clean baseline without stat corruption |
| **Manual Scoring Mode** | ✅ Completed | Edit total runs, wickets, overs, batter & bowler stats with validation |
| **Offline SQLite Persistence** | ✅ Completed | Stores matches, innings, deliveries, and tournament tables locally |
| **Innings Break & Target Chasing** | ✅ Completed | Automatic target calculation, remaining balls, RRR tracking |
| **Detailed Scorecards** | ✅ Completed | Batting, Bowling, FOW, Extras, Partnerships, Playing XI |
| **Tournaments & Points Table** | ✅ Completed | Real-time standings, Points, NRR, Orange Cap & Purple Cap |
| **Export & Social Sharing** | ✅ Completed | Share formatted match text summary, JSON backup, printable HTML |
| **Supabase Cloud Sync** | ✅ Completed | Service client, schema file, RLS policies, and .env.example |
| **Unit Test Coverage** | ✅ Completed | 12 automated unit tests passing 100% |
| **TypeScript Validation** | ✅ Completed | `tsc --noEmit` clean with 0 errors |
