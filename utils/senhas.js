const argon2 = require('argon2');
const bcrypt = require('bcrypt');

const ARGON2_OPTIONS = Object.freeze({
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1
});
const MAX_SENHA_BYTES = 1024;

function senhaDentroDoLimite(senha) {
  return typeof senha === 'string' && Buffer.byteLength(senha, 'utf8') <= MAX_SENHA_BYTES;
}

async function criarHash(senha) {
  if (!senhaDentroDoLimite(senha)) throw new RangeError('Senha excede o tamanho máximo permitido.');
  return argon2.hash(senha, ARGON2_OPTIONS);
}

async function verificarSenha(senha, hash) {
  if (!senhaDentroDoLimite(senha) || typeof hash !== 'string') return false;

  try {
    if (hash.startsWith('$argon2id$')) {
      return await argon2.verify(hash, senha);
    }

    if (/^\$2[aby]\$/.test(hash)) {
      return await bcrypt.compare(senha, hash);
    }
  } catch {
    return false;
  }

  return false;
}

function precisaAtualizarHash(hash) {
  return typeof hash === 'string' && /^\$2[aby]\$/.test(hash);
}

module.exports = { criarHash, verificarSenha, precisaAtualizarHash, senhaDentroDoLimite };
