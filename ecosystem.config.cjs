const path = require('path');

module.exports = {
  apps: [
    // ── Development ──────────────────────────────────────────────
    {
      name: 'dev',
      cwd: path.resolve(__dirname),
      script: 'npm',
      args: 'run dev',
      env: {
        NODE_ENV: 'development',
      },
      watch: false,
      autorestart: true,
      max_restarts: 10,
    },

    // ── Production ───────────────────────────────────────────────
    {
      name: 'prod',
      cwd: path.resolve(__dirname),
      script: 'npm',
      args: 'start',
      env: {
        NODE_ENV: 'production',
      },
      autorestart: true,
      max_restarts: 10,
    },
  ],
};
