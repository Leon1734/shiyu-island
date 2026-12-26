const { spawnSync } = require('node:child_process');
require('../tools/build-offline.cjs').buildOffline();
for (const name of ['self-check.cjs', 'storage-check.cjs', 'world-check.cjs', 'trail-check.cjs', 'nursery-check.cjs', 'paper-check.cjs', 'speech-check.cjs', 'companions-check.cjs', 'lexicon-check.cjs', 'word-pictures-check.cjs', 'studio-check.cjs', 'rhythm-check.cjs', 'pronunciation-check.cjs', 'anthology-check.cjs', 'book-check.cjs', 'classics-check.cjs', 'appreciation-check.cjs', 'android-check.cjs', 'offline-check.cjs', 'offline-client-check.cjs', 'http-check.cjs', 'launch-check.cjs']) {
  const result = spawnSync(process.execPath, [require('node:path').join(__dirname, name)], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
