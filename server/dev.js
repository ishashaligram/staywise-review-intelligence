import { spawn } from 'node:child_process';
import process from 'node:process';

const root = process.cwd();
const services = [
  spawn(process.execPath, ['server/index.js'], { cwd: root, stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { cwd: root, stdio: 'inherit' }),
];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of services) if (child.exitCode === null) child.kill();
  process.exitCode = code;
}

for (const child of services) child.on('exit', (code) => {
  if (!stopping && code !== 0) stop(code || 1);
});
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
