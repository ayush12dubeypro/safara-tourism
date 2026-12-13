import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const landingDir = path.join(rootDir, 'SAFARA-Landing-page');
const dashboardDir = path.join(rootDir, 'Dashboard', 'SAFARA-Dashboard');
const smartPlanningDir = path.join(rootDir, 'Smart_Planning');
const safetyCenterDir = path.join(rootDir, 'Safety_Center');
const travelCommunityDir = path.join(rootDir, 'Travel Community');
const aiAgentDir = path.join(rootDir, 'AI_Agent');
const pythonBin = process.env.PYTHON_BIN || (process.platform === 'win32' ? 'python' : 'python3');
const npmCli = process.env.npm_execpath;

if (!npmCli) {
  throw new Error('Run this command through npm: npm run dev');
}

const sharedEnvironment = {
  ...process.env,
  NEXT_PUBLIC_AUTH_API_URL:
    process.env.NEXT_PUBLIC_AUTH_API_URL || 'http://localhost:5179',
  NEXT_PUBLIC_LANDING_URL:
    process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:5173',
  NEXT_PUBLIC_DASHBOARD_URL:
    process.env.NEXT_PUBLIC_DASHBOARD_URL || 'http://localhost:5178',
  NEXT_PUBLIC_SMART_PLANNING_URL:
    process.env.NEXT_PUBLIC_SMART_PLANNING_URL ||
    'http://localhost:5174',
  NEXT_PUBLIC_SAFETY_CENTER_URL:
    process.env.NEXT_PUBLIC_SAFETY_CENTER_URL ||
    'http://localhost:5175',
  NEXT_PUBLIC_TRAVEL_COMMUNITY_URL:
    process.env.NEXT_PUBLIC_TRAVEL_COMMUNITY_URL ||
    'http://localhost:5177',
  VITE_AUTH_API_URL:
    process.env.VITE_AUTH_API_URL ||
    process.env.NEXT_PUBLIC_AUTH_API_URL ||
    'http://localhost:5179',
  VITE_LANDING_URL:
    process.env.VITE_LANDING_URL ||
    process.env.NEXT_PUBLIC_LANDING_URL ||
    'http://localhost:5173',
  VITE_DASHBOARD_URL:
    process.env.VITE_DASHBOARD_URL ||
    process.env.NEXT_PUBLIC_DASHBOARD_URL ||
    'http://localhost:5178',
  VITE_SMART_PLANNING_URL:
    process.env.VITE_SMART_PLANNING_URL ||
    process.env.NEXT_PUBLIC_SMART_PLANNING_URL ||
    'http://localhost:5174',
  VITE_SAFETY_CENTER_URL:
    process.env.VITE_SAFETY_CENTER_URL ||
    process.env.NEXT_PUBLIC_SAFETY_CENTER_URL ||
    'http://localhost:5175',
  VITE_TRAVEL_COMMUNITY_URL:
    process.env.VITE_TRAVEL_COMMUNITY_URL ||
    process.env.NEXT_PUBLIC_TRAVEL_COMMUNITY_URL ||
    'http://localhost:5177',
  AI_AGENT_URL: process.env.AI_AGENT_URL || 'http://127.0.0.1:5180',
};

const landingEnvironment = {
  ...sharedEnvironment,
};

const services = [
  {
    name: 'auth-api',
    command: process.execPath,
    args: ['scripts/auth-server.mjs'],
    cwd: rootDir,
    env: { ...sharedEnvironment, AUTH_API_PORT: process.env.AUTH_API_PORT || '5179' },
  },
  {
    name: 'landing',
    command: process.execPath,
    args: [npmCli, 'run', 'dev', '--', '--host', '0.0.0.0', '--port', '5173', '--strictPort'],
    cwd: landingDir,
    env: landingEnvironment,
  },
  {
    name: 'dashboard',
    command: process.execPath,
    args: [npmCli, 'run', 'dev', '--', '--host', '0.0.0.0', '--port', '5178', '--strictPort'],
    cwd: dashboardDir,
    env: sharedEnvironment,
  },
  {
    name: 'smart-planning-web',
    command: process.execPath,
    args: [npmCli, 'run', 'dev:web', '--', '--host', '0.0.0.0', '--port', '5174', '--strictPort'],
    cwd: smartPlanningDir,
    env: sharedEnvironment,
  },
  {
    name: 'smart-planning-api',
    command: process.execPath,
    args: ['server/server.js'],
    cwd: smartPlanningDir,
    env: { ...sharedEnvironment, PORT: process.env.SMART_PLANNING_API_PORT || '3001' },
  },
  {
    name: 'safety-center-web',
    command: process.execPath,
    args: [npmCli, 'run', 'dev:web', '--', '--host', '0.0.0.0', '--port', '5175', '--strictPort'],
    cwd: safetyCenterDir,
    env: {
      ...sharedEnvironment,
      SAFETY_API_URL: 'http://127.0.0.1:5176',
    },
  },
  {
    name: 'safety-center-api',
    command: process.execPath,
    args: ['dist-server/index.js'],
    cwd: safetyCenterDir,
    env: {
      ...sharedEnvironment,
      PORT: process.env.SAFETY_CENTER_API_PORT || '5176',
      APP_BASE_URL: 'http://localhost:5175',
      CORS_ORIGIN: 'http://localhost:5175',
    },
  },
  {
    name: 'travel-community',
    command: process.execPath,
    args: [npmCli, 'run', 'dev', '--', '--hostname', '0.0.0.0', '--port', '5177'],
    cwd: travelCommunityDir,
    env: sharedEnvironment,
  },
  {
    name: 'ai-agent',
    command: pythonBin,
    args: ['-m', 'uvicorn', 'main:app', '--host', '0.0.0.0', '--port', process.env.AI_AGENT_PORT || '5180'],
    cwd: aiAgentDir,
    env: {
      ...sharedEnvironment,
      SMART_PLANNING_API_URL: 'http://127.0.0.1:3001',
      SAFETY_CENTER_API_URL: 'http://127.0.0.1:5176',
    },
  },
];

const children = services.map((service) => {
  const child = spawn(service.command, service.args, {
    cwd: service.cwd,
    env: service.env,
    stdio: 'inherit',
  });

  child.on('error', (error) => {
    console.error(`[SAFARA] ${service.name} failed to start:`, error.message);
  });

  return { ...service, child };
});

console.log('\nSAFARA platform services');
console.log('Landing:        http://localhost:5173');
console.log('Dashboard:      http://localhost:5178/dashboard');
console.log('Auth API:       http://localhost:5179/api/auth/health');
console.log('Smart Planning: http://localhost:5174');
console.log('Planning API:   http://localhost:3001/api/health');
console.log('Safety Center:  http://localhost:5175');
console.log('Safety API:     http://localhost:5176/api/health');
console.log('Community:      http://localhost:5177/community');
console.log('AI Agent API:   http://localhost:5180/api/agent/health\n');

let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const { child } of children) {
    if (!child.killed) child.kill();
  }

  setTimeout(() => process.exit(exitCode), 250);
}

for (const { name, child } of children) {
  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    if (code && code !== 0) {
      console.error(`[SAFARA] ${name} exited with code ${code}.`);
      shutdown(code);
    } else if (signal) {
      console.error(`[SAFARA] ${name} stopped (${signal}).`);
      shutdown(1);
    }
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
