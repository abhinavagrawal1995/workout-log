#!/usr/bin/env node

/**
 * Workout data import tool — loads backup JSON into the Firestore emulator
 * 
 * Usage:
 *   node tools/import.js backups/workout-backup-2026-04-13.json
 *   node tools/import.js backups/workout-backup-2026-04-13.json --clear  # Clear emulator first
 */

const http = require('http');
const fs = require('fs');

const PROJECT_ID = 'workout-log-8e6cb';
const EMULATOR_HOST = 'localhost';
const EMULATOR_PORT = 8080;

function firestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) return { arrayValue: { values: val.map(firestoreValue) } };
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) fields[k] = firestoreValue(v);
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function httpRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: EMULATOR_HOST,
      port: EMULATOR_PORT,
      path,
      method,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer owner' },
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 400) {
          reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          return;
        }
        resolve(data ? JSON.parse(data) : null);
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function clearEmulator() {
  console.log('Clearing emulator data...');
  await httpRequest('DELETE',
    `/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    null
  );
}

async function importData(backupPath, shouldClear, targetUid) {
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));

  if (shouldClear) await clearEmulator();

  const basePath = `/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
  let totalWorkouts = 0;

  for (const [uid, userData] of Object.entries(backup.users)) {
    const destUid = targetUid || uid;
    for (const workout of userData.workouts) {
      const { id, ...data } = workout;
      const fields = {};
      for (const [k, v] of Object.entries(data)) fields[k] = firestoreValue(v);

      const docPath = `${basePath}/users/${destUid}/workouts?documentId=${id}`;
      await httpRequest('POST', docPath, { fields });
      totalWorkouts++;
    }
    console.log(`  ${uid} -> ${destUid}: ${userData.workouts.length} workouts imported`);
  }

  console.log(`\nImported ${totalWorkouts} workouts into emulator`);
}

async function main() {
  const args = process.argv.slice(2);
  const shouldClear = args.includes('--clear');
  const backupPath = args.find((a) => !a.startsWith('--'));
  const targetUidIndex = args.indexOf('--target-uid');
  const targetUid = targetUidIndex !== -1 ? args[targetUidIndex + 1] : null;

  if (!backupPath) {
    console.error('Usage: node tools/import.js <backup-file.json> [--clear]');
    process.exit(1);
  }

  if (!fs.existsSync(backupPath)) {
    console.error(`File not found: ${backupPath}`);
    process.exit(1);
  }

  console.log(`Importing from: ${backupPath}`);
  await importData(backupPath, shouldClear, targetUid);
}

main().catch((e) => {
  console.error('Import failed:', e.message);
  process.exit(1);
});
