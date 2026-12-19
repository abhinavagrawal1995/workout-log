# Setup & Development Guide

## Firebase Configuration

1. `cp firebase-config.template.js firebase-config.js`
2. Edit with your Firebase project credentials from Firebase Console
3. `firebase-config.js` is gitignored — never commit it.

## Local Development

### Quick Start

```bash
./tools/dev.sh
```

Starts emulators, creates test user, imports backup data.
Login: `test@test.com` / `test123456`

- App: http://localhost:5050
- Emulator UI: http://localhost:4000
- Dev mode (bypass cache): add `?dev=true`

### Port Conflicts

```bash
lsof -ti:8080 | xargs kill -9; lsof -ti:9099 | xargs kill -9
```

## Backup Tools

### Export from Production

Open deployed app, log in, paste `tools/browser-export.js` into DevTools console. Downloads JSON.

### Export from Emulator

```bash
node tools/backup.js --emulator
```

### Import into Emulator

```bash
node tools/import.js backups/your-backup.json                          # Append
node tools/import.js backups/your-backup.json --clear                  # Clear first
node tools/import.js backups/your-backup.json --target-uid NEW_UID     # Remap user
```

### Fix Warmup Data

```bash
node tools/fix-warmups.js backups/your-backup.json
```

## Deployment

```bash
firebase deploy --only hosting              # Deploy app
firebase deploy --only firestore:rules      # Deploy security rules
firebase deploy                             # Deploy everything
```
