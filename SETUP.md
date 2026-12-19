# Setup & Development Guide

## Firebase Configuration

1. `cp firebase-config.template.js firebase-config.js`
2. Edit with your Firebase project credentials from Firebase Console
3. `firebase-config.js` is gitignored — never commit it.

## Local Development

### Quick Start

```bash
firebase emulators:start
```

Starts the Auth, Firestore, and Hosting emulators (ports configured in `firebase.json`).
Login: sign up with any email/password in the app — the Auth emulator stores it locally.

- App: http://localhost:5050
- Emulator UI: http://localhost:4000
- Dev mode (bypass cache): add `?dev=true`

### Port Conflicts

```bash
lsof -ti:8080 | xargs kill -9; lsof -ti:9099 | xargs kill -9
```

## Backup Tools

### Export from Production

```bash
node tools/backup.js
```

Exports from production Firestore to `backups/workout-backup-{timestamp}.json`.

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

## Deployment

```bash
firebase deploy --only hosting              # Deploy app
firebase deploy --only firestore:rules      # Deploy security rules
firebase deploy                             # Deploy everything
```
