import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function resolveJavaHome() {
  const androidStudioJbr = 'C:\\Program Files\\Android\\Android Studio\\jbr';
  if (fs.existsSync(path.join(androidStudioJbr, 'bin', 'java.exe'))) {
    return androidStudioJbr;
  }
  return process.env.JAVA_HOME || '';
}

function resolveAndroidSdk() {
  if (process.env.ANDROID_HOME && fs.existsSync(process.env.ANDROID_HOME)) {
    return process.env.ANDROID_HOME;
  }
  if (process.env.ANDROID_SDK_ROOT && fs.existsSync(process.env.ANDROID_SDK_ROOT)) {
    return process.env.ANDROID_SDK_ROOT;
  }
  const winDefault = path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
  if (fs.existsSync(winDefault)) {
    return winDefault;
  }
  return '';
}

function main() {
  const androidDir = path.join(ROOT, 'android');
  if (!fs.existsSync(androidDir)) {
    throw new Error('android/ project directory not found. Run `npx cap add android` first.');
  }

  const javaHome = resolveJavaHome();
  const androidSdk = resolveAndroidSdk();
  if (!androidSdk) {
    throw new Error('Android SDK directory not found. Set ANDROID_HOME or install Android SDK.');
  }

  const env = { ...process.env };
  if (javaHome) {
    env.JAVA_HOME = javaHome;
    env.PATH = `${path.join(javaHome, 'bin')}${path.delimiter}${env.PATH || ''}`;
  }
  env.ANDROID_HOME = androidSdk;
  env.ANDROID_SDK_ROOT = androidSdk;

  const escapedSdk = androidSdk.replace(/\\/g, '\\\\');
  fs.writeFileSync(path.join(androidDir, 'local.properties'), `sdk.dir=${escapedSdk}\n`, 'utf8');

  console.log('1/4 Building web bundle...');
  execSync('npm run build:web', { cwd: ROOT, env, stdio: 'inherit' });

  console.log('2/4 Syncing Capacitor Android project...');
  execSync('npx cap sync android', { cwd: ROOT, env, stdio: 'inherit' });

  // Prevent recursively embedding previously built .apk inside the new APK
  const bundledDownloads = path.join(
    androidDir,
    'app',
    'src',
    'main',
    'assets',
    'public',
    'downloads',
  );
  if (fs.existsSync(bundledDownloads)) {
    fs.rmSync(bundledDownloads, { recursive: true, force: true });
  }

  console.log('3/4 Compiling signed debug Android APK via Gradle...');
  const gradleCmd = process.platform === 'win32' ? 'gradlew.bat assembleDebug' : './gradlew assembleDebug';
  execSync(gradleCmd, { cwd: androidDir, env, stdio: 'inherit' });

  const builtApk = path.join(
    androidDir,
    'app',
    'build',
    'outputs',
    'apk',
    'debug',
    'app-debug.apk',
  );
  if (!fs.existsSync(builtApk)) {
    throw new Error(`Expected compiled APK not found at ${builtApk}`);
  }

  const header = Buffer.alloc(2);
  const fd = fs.openSync(builtApk, 'r');
  try {
    fs.readSync(fd, header, 0, 2, 0);
  } finally {
    fs.closeSync(fd);
  }
  if (header.toString('ascii') !== 'PK') {
    throw new Error('Compiled APK failed ZIP/APK magic-byte verification.');
  }

  const stats = fs.statSync(builtApk);
  const publicDownloads = path.join(ROOT, 'web', 'public', 'downloads');
  const distDownloads = path.join(ROOT, 'web', 'dist', 'downloads');
  fs.mkdirSync(publicDownloads, { recursive: true });
  fs.mkdirSync(distDownloads, { recursive: true });

  const targetApkName = 'SikshaVoice-AI.apk';
  const publicApkPath = path.join(publicDownloads, targetApkName);
  const distApkPath = path.join(distDownloads, targetApkName);
  fs.copyFileSync(builtApk, publicApkPath);
  fs.copyFileSync(builtApk, distApkPath);

  const meta = {
    filename: targetApkName,
    sizeBytes: stats.size,
    version: '1.0.0',
    packageId: 'in.sikshavoice.app',
    builtAt: new Date().toISOString(),
  };
  const metaJson = `${JSON.stringify(meta, null, 2)}\n`;
  fs.writeFileSync(path.join(publicDownloads, 'apk-info.json'), metaJson, 'utf8');
  fs.writeFileSync(path.join(distDownloads, 'apk-info.json'), metaJson, 'utf8');

  console.log(
    `4/4 APK ready: ${publicApkPath} (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`,
  );
}

main();
