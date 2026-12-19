/**
 * Migrate live Firestore data to new schema.
 * Run from browser console while logged in, or via emulator with auth token.
 *
 * Usage (emulator): node tools/migrate-firestore.js <uid>
 * Usage (prod): paste into browser console while logged in
 */

const EMULATOR = process.argv[2];

if (!EMULATOR) {
  console.error("Usage: node tools/migrate-firestore.js <uid>");
  process.exit(1);
}

const BASE = "http://127.0.0.1:8080";
const uid = EMULATOR;

async function run() {
  const res = await fetch(
    `${BASE}/v1/projects/workout-log-8e6cb/databases/(default)/documents/users/${uid}/workouts?pageSize=300`,
    { headers: { Authorization: "Bearer owner" } }
  );
  const body = await res.json();
  const docs = body.documents || [];
  console.log(`Found ${docs.length} workouts to check`);

  let migrated = 0;
  for (const doc of docs) {
    const fields = doc.fields;
    let changed = false;

    // Migrate type → routineName
    if (fields.type && !fields.routineName) {
      fields.routineName = fields.type;
      delete fields.type;
      changed = true;
    }

    // Add source if missing
    if (!fields.source) {
      fields.source = { stringValue: "paste" };
      changed = true;
    }

    // Migrate sets: isWarmup → setType
    if (fields.exercises && fields.exercises.arrayValue) {
      for (const ex of fields.exercises.arrayValue.values || []) {
        const exFields = ex.mapValue.fields;
        if (exFields.sets && exFields.sets.arrayValue) {
          for (const set of exFields.sets.arrayValue.values || []) {
            const sf = set.mapValue.fields;
            if (sf.isWarmup !== undefined && sf.setType === undefined) {
              const isWarmup = sf.isWarmup.booleanValue;
              sf.setType = { stringValue: isWarmup ? "warmup" : "normal" };
              delete sf.isWarmup;
              changed = true;
            }
          }
        }
      }
    }

    if (changed) {
      const patchRes = await fetch(`${BASE}/v1/${doc.name}`, {
        method: "PATCH",
        headers: {
          Authorization: "Bearer owner",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ fields }),
      });
      if (patchRes.ok) migrated++;
      else console.error(`Failed to migrate ${doc.name}: ${patchRes.status}`);
    }
  }

  console.log(`Migrated ${migrated} of ${docs.length} workouts`);
}

run().catch(console.error);
