const test = require('node:test');
const assert = require('node:assert/strict');
const { proximoIndiceAba } = require('../../docs/demo/tabNavigation');

const abas = [{}, { disabled: true }, {}, {}];

test('setas movem o foco e fazem wrap, ignorando abas desabilitadas', () => {
  assert.equal(proximoIndiceAba(abas, 0, 'ArrowRight'), 2);
  assert.equal(proximoIndiceAba(abas, 2, 'ArrowLeft'), 0);
  assert.equal(proximoIndiceAba(abas, 3, 'ArrowRight'), 0);
  assert.equal(proximoIndiceAba(abas, 0, 'ArrowLeft'), 3);
});

test('Home e End levam à primeira e à última aba habilitadas', () => {
  assert.equal(proximoIndiceAba(abas, 2, 'Home'), 0);
  assert.equal(proximoIndiceAba(abas, 0, 'End'), 3);
});

test('teclas não mapeadas e conjuntos sem abas habilitadas não mudam foco', () => {
  assert.equal(proximoIndiceAba(abas, 0, 'Escape'), -1);
  assert.equal(proximoIndiceAba([{ disabled: true }], 0, 'ArrowRight'), -1);
});
