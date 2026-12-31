const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const lock = require('./package-lock.json').packages;
const root = process.cwd();

function needsInstall() {
  try {
    const installed = require('./node_modules/.package-lock.json').packages;
    return Object.entries(lock).some(([key, pkg]) => key && !pkg.optional &&
      (installed[key]?.version !== pkg.version || !fs.existsSync(path.join(key, 'package.json'))));
  } catch {
    return true;
  }
}

function run(args) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

async function main() {
  const port = Number(process.env.RCT_METRO_PORT || 8081);
  const url = 'http://127.0.0.1:' + port;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3000),
      headers: { accept: 'application/expo+json', 'expo-platform': 'android' } });
    const manifest = await response.json();
    if (manifest.extra?.expoClient?._internal?.projectRoot === root) {
      console.log('Community Events is already running at ' + url);
      if (needsInstall()) console.warn('Stop Metro and restart to apply dependency changes.');
      return;
    }
  } catch { /* No matching development server. */ }
  if (needsInstall()) {
    console.log('Installing locked dependencies...');
    run([process.env.npm_execpath, 'ci', '--legacy-peer-deps', '--no-audit', '--no-fund']);
  }
  run([require.resolve('expo/bin/cli'), 'start', '--port', String(port), ...process.argv.slice(2)]);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
