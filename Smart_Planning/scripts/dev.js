import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmBin = isWindows ? 'npm.cmd' : 'npm';

const processes = [
  spawn(process.execPath, ['server/server.js'], { stdio: 'inherit' }),
  spawn(npmBin, ['run', 'dev:web'], { stdio: 'inherit', shell: isWindows }),
];

function stopAll(code = 0) {
  for (const child of processes) child.kill();
  process.exit(code);
}

for (const child of processes) {
  child.on('exit', (code) => {
    if (code && code !== 0) stopAll(code);
  });
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
