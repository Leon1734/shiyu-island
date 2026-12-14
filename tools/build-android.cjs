/**
 * Build a zero-dependency signed Android APK wrapping public/ via native Android SDK tools.
 */
const { execFileSync, execSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const ANDROID_DIR = path.join(ROOT, 'android');
const PUBLIC_DIR = path.join(ROOT, 'public');
const BUILD_DIR = path.join(ANDROID_DIR, 'build');
const RELEASES_DIR = path.join(ROOT, 'releases');

function findExisting(candidates) {
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

function highestSubdir(dir, prefix = '') {
  if (!fs.existsSync(dir)) return null;
  const entries = fs.readdirSync(dir, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name.startsWith(prefix))
    .map(d => d.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return entries.length ? path.join(dir, entries[entries.length - 1]) : null;
}

function resolveToolchain() {
  const userHome = process.env.USERPROFILE || process.env.HOME || '';
  const sdkDir = findExisting([
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    path.join(userHome, '.android-sdk'),
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk'),
  ]);
  if (!sdkDir) throw new Error('Android SDK not found. Set ANDROID_HOME or install ~/.android-sdk.');

  const platformDir = highestSubdir(path.join(sdkDir, 'platforms'), 'android-');
  const buildToolsDir = highestSubdir(path.join(sdkDir, 'build-tools'));
  if (!platformDir || !buildToolsDir) throw new Error('Android platform or build-tools missing in ' + sdkDir);

  const ext = process.platform === 'win32' ? '.exe' : '';
  const bat = process.platform === 'win32' ? '.bat' : '';

  const javaDirs = [
    process.env.JAVA_HOME,
    'C:\\Program Files\\Java\\jdk-23',
    'C:\\Program Files\\Java\\jdk-26.0.1',
    'C:\\Program Files\\Java\\jdk-21',
    'C:\\Program Files\\Java\\jdk-17',
  ];
  const javaHome = findExisting(javaDirs.filter(Boolean));
  let javac = javaHome ? path.join(javaHome, 'bin', 'javac' + ext) : 'javac';
  let keytool = javaHome ? path.join(javaHome, 'bin', 'keytool' + ext) : 'keytool';
  if (!fs.existsSync(javac)) javac = 'javac';
  if (!fs.existsSync(keytool)) keytool = 'keytool';

  return {
    sdkDir,
    javaHome,
    androidJar: path.join(platformDir, 'android.jar'),
    aapt2: path.join(buildToolsDir, 'aapt2' + ext),
    d8: path.join(buildToolsDir, 'd8' + bat),
    zipalign: path.join(buildToolsDir, 'zipalign' + ext),
    apksigner: path.join(buildToolsDir, 'apksigner' + bat),
    javac,
    keytool,
  };
}

function run(cmd, args, cwd = ROOT, extraEnv = {}) {
  const env = { ...process.env, ...extraEnv };
  const isWinCmd = process.platform === 'win32' && /\.(bat|cmd)$/i.test(cmd);
  if (isWinCmd) {
    const cmdLine = [cmd, ...args].map(a => (/\s/.test(String(a)) ? `"${String(a)}"` : String(a))).join(' ');
    execSync(cmdLine, { cwd, stdio: 'pipe', env });
  } else {
    execFileSync(cmd, args, { cwd, stdio: 'pipe', env });
  }
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function versionCodeFromSemver(ver) {
  const m = String(ver).match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return '2500';
  return String(Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]));
}

function buildApk() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const version = pkg.version || '0.25.0';
  const versionCode = versionCodeFromSemver(version);
  const tools = resolveToolchain();

  const genDir = path.join(BUILD_DIR, 'gen');
  const clsDir = path.join(BUILD_DIR, 'classes');
  const dexDir = path.join(BUILD_DIR, 'dex');
  const resCompiledDir = path.join(BUILD_DIR, 'res-compiled');
  const resStageDir = path.join(BUILD_DIR, 'res');
  const assetsStageDir = path.join(BUILD_DIR, 'assets');
  const wwwDir = path.join(assetsStageDir, 'www');
  const keystorePath = path.join(BUILD_DIR, 'shiyu-debug.keystore');

  for (const d of [genDir, clsDir, dexDir, resCompiledDir, resStageDir, assetsStageDir]) {
    fs.rmSync(d, { recursive: true, force: true });
    fs.mkdirSync(d, { recursive: true });
  }
  fs.mkdirSync(RELEASES_DIR, { recursive: true });

  // Stage public/ assets inside assets/www/ so everything loads strictly offline.
  copyDir(PUBLIC_DIR, wwwDir);

  // Stage resources and derive launcher icons from existing public/icons PNGs.
  copyDir(path.join(ANDROID_DIR, 'res'), resStageDir);
  const icon192 = path.join(PUBLIC_DIR, 'icons', 'icon-192.png');
  const icon512 = path.join(PUBLIC_DIR, 'icons', 'icon-512.png');
  for (const [density, srcIcon] of [['mipmap-xxhdpi', icon192], ['mipmap-xxxhdpi', icon512]]) {
    const dir = path.join(resStageDir, density);
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(srcIcon, path.join(dir, 'ic_launcher.png'));
  }

  const manifestTpl = fs.readFileSync(path.join(ANDROID_DIR, 'AndroidManifest.xml'), 'utf8');
  const stagedManifest = path.join(BUILD_DIR, 'AndroidManifest.xml');
  fs.writeFileSync(
    stagedManifest,
    manifestTpl
      .replace(/android:versionCode="[^"]*"/, `android:versionCode="${versionCode}"`)
      .replace(/android:versionName="[^"]*"/, `android:versionName="${version}"`),
    'utf8'
  );

  // Keep Java shell version status synced with package.json.
  const javaSrc = path.join(ANDROID_DIR, 'src', 'com', 'shiyuisland', 'app', 'MainActivity.java');
  const stagedJavaDir = path.join(BUILD_DIR, 'src', 'com', 'shiyuisland', 'app');
  fs.rmSync(path.join(BUILD_DIR, 'src'), { recursive: true, force: true });
  fs.mkdirSync(stagedJavaDir, { recursive: true });
  const stagedJava = path.join(stagedJavaDir, 'MainActivity.java');
  fs.writeFileSync(
    stagedJava,
    fs.readFileSync(javaSrc, 'utf8').replace(/"version":"[^"]*"/, `"version":"${version}"`),
    'utf8'
  );

  const flatZip = path.join(BUILD_DIR, 'compiled-res.zip');
  run(tools.aapt2, ['compile', '--dir', resStageDir, '-o', flatZip]);

  const baseApk = path.join(BUILD_DIR, 'base.apk');
  run(tools.aapt2, [
    'link',
    '-o', baseApk,
    '-I', tools.androidJar,
    '--manifest', stagedManifest,
    '--java', genDir,
    '-A', assetsStageDir,
    '--auto-add-overlay',
    flatZip,
  ]);

  const rJava = path.join(genDir, 'com', 'shiyuisland', 'app', 'R.java');
  run(tools.javac, [
    '--release', '8',
    '-encoding', 'UTF-8',
    '-classpath', tools.androidJar,
    '-d', clsDir,
    rJava,
    stagedJava,
  ]);

  const classFiles = [];
  function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith('.class')) classFiles.push(full);
    }
  }
  walk(clsDir);
  if (!classFiles.length) throw new Error('No compiled .class files produced');

  const javaEnv = tools.javaHome ? { JAVA_HOME: tools.javaHome, PATH: path.join(tools.javaHome, 'bin') + path.delimiter + (process.env.PATH || '') } : {};
  run(tools.d8, ['--lib', tools.androidJar, '--min-api', '24', '--output', dexDir, ...classFiles], ROOT, javaEnv);
  const classesDex = path.join(dexDir, 'classes.dex');
  if (!fs.existsSync(classesDex)) throw new Error('d8 failed to produce classes.dex');

  // Inject classes.dex into the base APK via Python zipfile before alignment and signing.
  const combinedApk = path.join(BUILD_DIR, 'combined.apk');
  fs.copyFileSync(baseApk, combinedApk);
  const pyScript = [
    'import zipfile, sys',
    'with zipfile.ZipFile(sys.argv[1], "a") as zf:',
    '    zf.write(sys.argv[2], "classes.dex", compress_type=zipfile.ZIP_STORED)',
  ].join('\n');
  execFileSync('python', ['-c', pyScript, combinedApk, classesDex], { cwd: ROOT, stdio: 'pipe' });

  const alignedApk = path.join(BUILD_DIR, 'aligned.apk');
  run(tools.zipalign, ['-f', '-p', '4', combinedApk, alignedApk]);

  if (!fs.existsSync(keystorePath)) {
    run(tools.keytool, [
      '-genkeypair',
      '-v',
      '-keystore', keystorePath,
      '-alias', 'shiyu-debug',
      '-keyalg', 'RSA',
      '-keysize', '2048',
      '-validity', '10000',
      '-storepass', 'shiyu2026',
      '-keypass', 'shiyu2026',
      '-dname', 'CN=Shiyu Island, OU=ParentChild, O=Shiyu, L=Jinan, ST=SD, C=CN',
    ]);
  }

  const outApk = path.join(RELEASES_DIR, `shiyu-island-v${version}-android.apk`);
  run(tools.apksigner, [
    'sign',
    '--ks', keystorePath,
    '--ks-pass', 'pass:shiyu2026',
    '--key-pass', 'pass:shiyu2026',
    '--ks-key-alias', 'shiyu-debug',
    '--out', outApk,
    alignedApk,
  ], ROOT, javaEnv);
  run(tools.apksigner, ['verify', '--verbose', outApk], ROOT, javaEnv);

  const bytes = fs.readFileSync(outApk);
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  return { outApk, bytes: bytes.length, sha256, version, sdk: path.basename(path.dirname(tools.androidJar)) };
}

if (require.main === module) {
  try {
    const info = buildApk();
    console.log(`Android APK ready: ${path.relative(ROOT, info.outApk)} (${Math.ceil(info.bytes / 1024)} KB, ${info.bytes} bytes, SHA-256 ${info.sha256}, SDK ${info.sdk})`);
  } catch (err) {
    console.error('APK build failed:', err.stderr ? err.stderr.toString('utf8') : err.message);
    process.exitCode = 1;
  }
}

module.exports = { buildApk };
