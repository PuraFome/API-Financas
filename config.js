require('dotenv').config({ quiet: true });

function readConfig(env = process.env) {
  const required = ['DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET'];
  const missing = required.filter(name => !env[name]);
  if (missing.length) {
    throw new Error(`Variáveis de ambiente ausentes: ${missing.join(', ')}`);
  }

  if (env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET deve ter pelo menos 32 caracteres.');
  }

  const bcryptRounds = Number(env.BCRYPT_ROUNDS || 10);
  if (!Number.isInteger(bcryptRounds) || bcryptRounds < 10 || bcryptRounds > 15) {
    throw new Error('BCRYPT_ROUNDS deve ser um inteiro entre 10 e 15.');
  }

  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT deve ser um inteiro entre 1 e 65535.');
  }

  const connectionLimit = Number(env.DB_CONNECTION_LIMIT || 4);
  if (!Number.isInteger(connectionLimit) || connectionLimit < 1 || connectionLimit > 20) {
    throw new Error('DB_CONNECTION_LIMIT deve ser um inteiro entre 1 e 20.');
  }

  const trustProxyHops = Number(env.TRUST_PROXY_HOPS || 0);
  if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0 || trustProxyHops > 5) {
    throw new Error('TRUST_PROXY_HOPS deve ser um inteiro entre 0 e 5.');
  }

  return Object.freeze({
    nodeEnv: env.NODE_ENV || 'development',
    port,
    bcryptRounds,
    connectionLimit,
    trustProxyHops
  });
}

module.exports = readConfig();
