function error(err, req) {
  const record = {
    level: 'error',
    event: 'request_failed',
    requestId: req && req.id,
    errorName: err && err.name ? err.name : 'Error',
    errorCode: err && typeof err.code === 'string' ? err.code : undefined
  };
  process.stderr.write(`${JSON.stringify(record)}\n`);
}

module.exports = { error };
