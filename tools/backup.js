#!/usr/bin/env node

/**
 * Workout data backup tool
 * 
 * Usage:
 *   node tools/backup.js                          # Export from production Firestore
 *   node tools/backup.js --emulator               # Export from local emulator
 *   node tools/backup.js --emulator --uid USER_ID  # Export specific user from emulator
 * 
 * Output: backups/workout-backup-{timestamp}.json
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PROJECT_ID = 'workout-log-8e6cb';
const EMULATOR_HOST = 'localhost:8080';

function request(url, useHttp = false) {
  return new Promise((resolve, reject) => {
    const mod = useHttp ? http : https;
    const parsed = new URL(url);
    const options = {
      hostname: parsed.hostname,
      port: parsed.port,
      path: parsed.pathname + parsed.search,
      headers: useHttp ? { 'Authorization': 'Bearer owner' } : {},
    };
    mod.get(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          return;
        }
        resolve(JSON.parse(data));
      });
    }).on('error', reject);
  });
}

function parseFirestoreValue(value) {
  if (value.stringValue !== undefined) return value.stringValue;
  if (value.integerValue !== undefined) return parseInt(value.integerValue);
  if (value.doubleValue !== undefined) return value.doubleValue;
  if (value.booleanValue !== undefined) return value.booleanValue;
  if (value.timestampValue !== undefined) return value.timestampValue;
  if (value.nullValue !== undefined) return null;
  if (value.arrayValue) {
    return (value.arrayValue.values || []).map(parseFirestoreValue);
  }
  if (value.mapValue) {
    return parseFirestoreFields(value.mapValue.fields || {});
  }
  return value;
}

function parseFirestoreFields(fields) {
  const result = {};
  for (const [key, value] of Object.entries(fields)) {
    result[key] = parseFirestoreValue(value);
  }
  return result;
}

async function listDocuments(basePath, useEmulator) {
  const host = useEmulator
    ? `http://${EMULATOR_HOST}/v1`
    : `https://firestore.googleapis.com/v1`;
  const allDocs = [];
  let pageToken = '';
  try {
    do {
      const sep = basePath.includes('?') ? '&' : '?';
      const url = `${host}/${basePath}${sep}pageSize=100${pageToken ? '&pageToken=' + pageToken : ''}`;
      const data = await request(url, useEmulator);
      if (data.documents) allDocs.push(...data.documents);
      pageToken = data.nextPageToken || '';
    } while (pageToken);
    return allDocs;
  } catch (e) {
    if (e.message.includes('404')) return [];
    throw e;
  }
}

async function exportData(useEmulator, filterUid) {
  const projectPath = `projects/${PROJECT_ID}/databases/(default)/documents`;

  // Get all user documents
  const users = await listDocuments(`${projectPath}/users`, useEmulator);
  const backup = { exportDate: new Date().toISOString(), users: {} };

  for (const userDoc of users) {
    const uid = userDoc.name.split('/').pop();
    if (filterUid && uid !== filterUid) continue;

    // Get workouts subcollection
    const workouts = await listDocuments(`${projectPath}/users/${uid}/workouts`, useEmulator);
    
    backup.users[uid] = {
      workouts: workouts.map((doc) => ({
        id: doc.name.split('/').pop(),
        ...parseFirestoreFields(doc.fields || {}),
      })),
    };

    console.log(`  ${uid}: ${workouts.length} workouts`);
  }

  return backup;
}

async function main() {
  const args = process.argv.slice(2);
  const useEmulator = args.includes('--emulator');
  const uidIndex = args.indexOf('--uid');
  const filterUid = uidIndex !== -1 ? args[uidIndex + 1] : null;

  const source = useEmulator ? 'emulator' : 'production';
  console.log(`Exporting from ${source}...`);

  if (!useEmulator) {
    console.log('Note: Production export requires Firestore to have public read rules or use a service account.');
    console.log('For authenticated export, use the Firebase console export or add --emulator for local data.\n');
  }

  const backup = await exportData(useEmulator, filterUid);
  const userCount = Object.keys(backup.users).length;
  const workoutCount = Object.values(backup.users).reduce((sum, u) => sum + u.workouts.length, 0);

  // Write backup file
  const backupDir = path.join(__dirname, '..', 'backups');
  fs.mkdirSync(backupDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `workout-backup-${timestamp}.json`;
  const filepath = path.join(backupDir, filename);

  fs.writeFileSync(filepath, JSON.stringify(backup, null, 2));
  console.log(`\nExported ${workoutCount} workouts from ${userCount} user(s)`);
  console.log(`Saved to: ${filepath}`);
}

main().catch((e) => {
  console.error('Export failed:', e.message);
  process.exit(1);
});
