# Expense Tracker Mobile

This folder wraps the existing `expense-tracker-ui` web app into a native mobile app shell using Capacitor.

## Quick mode switch (Web or Mobile)

From the workspace root:

```powershell
./run-modes.ps1
```

Or run directly:

```powershell
./run-modes.ps1 -Mode web
./run-modes.ps1 -Mode mobile
./run-modes.ps1 -Mode stop
```

## One-time setup

```powershell
cd expense-tracker-mobile
npm install
npm run add:android
```

(Optional for macOS only)

```powershell
npm run add:ios
```

## Running on Android

1. Start backend:

```powershell
cd ../expense-tracker-backend
mvn spring-boot:run
```

2. Set API host in app Settings:
- Open Settings page in the app.
- In "API Connection", set host as:
  - `10.0.2.2` for Android emulator.
  - Your laptop LAN IP (for physical device), for example `192.168.1.10`.

3. Sync and open Android project:

```powershell
cd ../expense-tracker-mobile
npm run sync
npm run open:android
```

Then run from Android Studio.

## Notes

- Web assets are served from `../expense-tracker-ui`.
- No UI rewrite is needed; existing pages are reused.
