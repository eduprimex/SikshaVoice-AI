import { spawn } from 'node:child_process';

const processes = [];
let shuttingDown = false;

function launch(name, args) {
  const proc = spawn('npm', args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  processes.push(proc);
  proc.on('exit', (code) => {
    if (!shuttingDown && code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  return proc;
}

launch('server', ['--prefix', 'server', 'run', 'dev']);
launch('web', ['--prefix', 'web', 'run', 'dev']);

function shutdown() {
  shuttingDown = true;
  for (const proc of processes) {
    if (!proc.killed) {
      proc.kill();
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
