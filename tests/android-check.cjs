const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const manifest = fs.readFileSync(path.join(root, 'android', 'AndroidManifest.xml'), 'utf8');
const java = fs.readFileSync(path.join(root, 'android', 'src', 'com', 'shiyuisland', 'app', 'MainActivity.java'), 'utf8');
const builder = require('../tools/build-android.cjs');

function expectedVersionCode(ver) {
  const m = String(ver).match(/^(\d+)\.(\d+)\.(\d+)/);
  assert(m, 'semver version expected');
  return String(Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]));
}

// Manifest: zero permissions, offline-safe flags, synced version.
assert(!/<uses-permission\b/i.test(manifest), 'AndroidManifest must not request any permissions');
assert(manifest.includes('android:usesCleartextTraffic="false"'), 'cleartext traffic must be disabled');
assert(manifest.includes('android:allowBackup="false"'), 'allowBackup must be disabled');
assert(manifest.includes('android:minSdkVersion="24"'), 'minSdkVersion 24 expected');
assert(manifest.includes('android:targetSdkVersion="35"'), 'targetSdkVersion 35 expected');
assert(manifest.includes(`android:versionName="${pkg.version}"`), 'manifest versionName must match package.json');
assert(manifest.includes(`android:versionCode="${expectedVersionCode(pkg.version)}"`), 'manifest versionCode must match package.json');

// MainActivity: offline TTS, insets handling, outbound blocking, synced status version.
assert(java.includes('TextToSpeech'), 'MainActivity must wire native TextToSpeech');
assert(java.includes('UtteranceProgressListener'), 'MainActivity must report TTS utterance progress');
assert(java.includes('tts.shutdown()'), 'MainActivity must shut down TextToSpeech in onDestroy');
assert(java.includes('setOnApplyWindowInsetsListener'), 'MainActivity must handle edge-to-edge WindowInsets');
assert(java.includes('shouldOverrideUrlLoading'), 'MainActivity must block outbound URL navigation');
assert(java.includes('/__shiyu/status'), 'MainActivity must answer /__shiyu/status offline');
assert(java.includes(`\\"version\\":\\"${pkg.version}\\"`), 'MainActivity status version must match package.json');

// Reject unintended external URLs in Java source.
const urls = java.match(/https?:\/\/[^\s"'\\)]+/g) || [];
for (const url of urls) {
  assert(url.startsWith('https://appassets.androidplatform.net'), 'unexpected external URL in MainActivity.java: ' + url);
}

// Builder module contract.
assert.equal(typeof builder.buildApk, 'function', 'build-android.cjs must export buildApk');

console.log('PASS: Android manifest zero-permission policy, synced version, native offline TTS lifecycle, edge-to-edge insets, outbound blocking and build script contract.');
