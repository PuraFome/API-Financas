const config = require('./config');
const app = require('./app');
const { migrar } = require('./database/migrate');

if (require.main === module) {
  migrar().then(() => {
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
  }).catch(error => {
    process.stderr.write(JSON.stringify({ level: 'error', event: 'startup_failed', message: error.message }) + '\n');
    require('./database/connection').end()
      .catch(() => {})
      .finally(() => { process.exitCode = 1; });
  });
}

module.exports = app;
