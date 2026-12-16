module.exports = {
  apps: [
    {
      name: "snake",
      cwd: __dirname,
      script: "npm",
      args: "run dev -- --port 5200",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "300M",
      time: true,
    },
  ],
};
