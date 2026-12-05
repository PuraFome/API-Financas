const config = require('./config');
const app = require('./app');

if (require.main === module) {
  const server = app.listen(config.port, () => {
    process.stdout.write(JSON.stringify({ level: 'info', event: 'api_started', port: config.port }) + '\n');
  });

  const shutdown = signal => {
    process.stdout.write(JSON.stringify({ level: 'info', event: 'shutdown_started', signal }) + '\n');
    server.close(() => {
      require('./database/connection').end()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

module.exports = app;
