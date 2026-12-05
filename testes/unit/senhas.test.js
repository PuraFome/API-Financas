const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const senhas = require('../../utils/senhas');

test('hashes novos usam Argon2id e verificam a senha correta', async () => {
  const hash = await senhas.criarHash('Senha segura 123');
  assert.match(hash, /^\$argon2id\$/);
  assert.equal(await senhas.verificarSenha('Senha segura 123', hash), true);
  assert.equal(await senhas.verificarSenha('outra senha', hash), false);
  assert.equal(senhas.precisaAtualizarHash(hash), false);
});

test('hashes bcrypt legados continuam válidos e indicam migração', async () => {
  const hash = await bcrypt.hash('Senha legada 123', 4);
  assert.equal(await senhas.verificarSenha('Senha legada 123', hash), true);
  assert.equal(await senhas.verificarSenha('senha incorreta', hash), false);
  assert.equal(senhas.precisaAtualizarHash(hash), true);
});

test('hashes desconhecidos e entradas inválidas falham fechados', async () => {
  assert.equal(await senhas.verificarSenha('senha', 'hash inválido'), false);
  assert.equal(await senhas.verificarSenha(null, '$argon2id$invalid'), false);
  assert.equal(senhas.precisaAtualizarHash('hash inválido'), false);
});

test('limite de 1.024 bytes conta UTF-8 e impede entrada excessiva', async () => {
  assert.equal(senhas.senhaDentroDoLimite('a'.repeat(1024)), true);
  assert.equal(senhas.senhaDentroDoLimite('é'.repeat(513)), false);
  await assert.rejects(senhas.criarHash('a'.repeat(1025)), RangeError);
  assert.equal(await senhas.verificarSenha('a'.repeat(1025), '$argon2id$malformado'), false);
});
