import { execSync } from 'node:child_process';
import os from 'node:os';

const target = process.argv[2] || 'all';
const platform = os.platform(); // 'win32' | 'darwin' | 'linux'

function hasCmd(cmd: string): boolean {
  try {
    execSync(platform === 'win32' ? `where.exe ${cmd}` : `which ${cmd}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function run(cmd: string) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

const results: Array<{ target: string; status: string; reason: string }> = [];

function buildDesktop() {
  run('pnpm --filter @rail-bd/desktop-tauri build');
  if (hasCmd('cargo')) {
    run('pnpm --filter @rail-bd/desktop-tauri exec tauri build');
    results.push({ target: `desktop (${platform})`, status: 'BUILT', reason: 'Native Tauri installer built' });
  } else {
    console.log('[SKIP] Native Tauri installer skipped: Rust/Cargo not installed on this machine (built web dist/ only).');
    results.push({ target: `desktop (${platform})`, status: 'PARTIAL (dist/ only)', reason: 'cargo not installed (use GitHub Actions CI)' });
  }
}

function buildAndroid(flavor: 'standard' | 'huawei') {
  run('pnpm --filter @rail-bd/mobile-capacitor build');
  const hasSdk = Boolean(process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT);
  if (hasSdk && hasCmd('gradle')) {
    results.push({ target: `android-${flavor}`, status: 'READY', reason: 'SDK + Gradle present' });
  } else {
    console.log(`[SKIP] Android (${flavor}) native APK/AAB skipped: ANDROID_HOME / Gradle not installed on this machine (built Capacitor web dist/ only).`);
    results.push({ target: `android-${flavor}`, status: 'PARTIAL (dist/ only)', reason: 'ANDROID_HOME / Gradle missing (use GitHub Actions CI)' });
  }
}

function buildIos() {
  run('pnpm --filter @rail-bd/mobile-capacitor build');
  if (platform === 'darwin' && hasCmd('xcodebuild')) {
    results.push({ target: 'ios', status: 'READY', reason: 'macOS + Xcode present' });
  } else {
    console.log(`[SKIP] iOS .ipa skipped: requires macOS + Xcode + Apple Developer account (current OS: ${platform}).`);
    results.push({ target: 'ios', status: 'SKIPPED', reason: `Requires macOS + Xcode (current OS: ${platform})` });
  }
}

if (target === 'desktop') buildDesktop();
else if (target === 'android') buildAndroid('standard');
else if (target === 'huawei') buildAndroid('huawei');
else if (target === 'ios') buildIos();
else {
  buildDesktop();
  buildAndroid('standard');
  buildAndroid('huawei');
  buildIos();
}

console.log('\n=== PLATFORM BUILD SUMMARY ===');
console.table(results);
