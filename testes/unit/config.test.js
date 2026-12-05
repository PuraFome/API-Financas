const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const SEGREDO_EXEMPLO_HISTORICO = 'frase_longa_e_dificil_de_adivinhar_com_32_ou_mais_caracteres';

function carregarConfig({ nodeEnv, jwtSecret }) {
  return spawnSync(process.execPath, ['-e', "require('./config')"], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: {
      ...process.env,
      NODE_ENV: nodeEnv,
      DB_USER: 'test-user',
      DB_PASSWORD: 'test-password',
      DB_NAME: 'test-db',
      JWT_SECRET: jwtSecret,
      PORT: '3000',
      DB_CONNECTION_LIMIT: '4',
      TRUST_PROXY_HOPS: '0'
    }
  });
}

test('segredo JWT de exemplo legado é rejeitado em produção', () => {
  const result = carregarConfig({ nodeEnv: 'production', jwtSecret: SEGREDO_EXEMPLO_HISTORICO });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /JWT_SECRET de exemplo não pode ser usado em produção/);
});

test('segredo JWT aleatório válido inicia em produção', () => {
  const result = carregarConfig({ nodeEnv: 'production', jwtSecret: 'a'.repeat(64) });
  assert.equal(result.status, 0, result.stderr);
});

test('segredo JWT abaixo de 32 caracteres é rejeitado', () => {
  const result = carregarConfig({ nodeEnv: 'development', jwtSecret: 'curto' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /JWT_SECRET deve ter pelo menos 32 caracteres/);
});
