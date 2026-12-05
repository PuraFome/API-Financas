const test = require('node:test');
const assert = require('node:assert/strict');
const { validarCamposCartao } = require('../../utils/fonteDestinoValidation');

test('valida campos obrigatórios e limites de cartão de crédito', () => {
  assert.deepEqual(validarCamposCartao({}), {
    dia_fechamento: 'Dia de fechamento é obrigatório para cartão de crédito.',
    dia_vencimento: 'Dia de vencimento é obrigatório para cartão de crédito.',
    limite: 'Limite é obrigatório para cartão de crédito.'
  });
  assert.deepEqual(validarCamposCartao({
    dia_fechamento: 0,
    dia_vencimento: 32,
    limite: '0'
  }), {
    dia_fechamento: 'Dia de fechamento deve ser inteiro entre 1 e 31.',
    dia_vencimento: 'Dia de vencimento deve ser inteiro entre 1 e 31.',
    limite: 'Limite deve ser número maior que zero.'
  });
});

test('aceita fechamento/vencimento entre 1 e 31 e limite monetário válido', () => {
  assert.deepEqual(validarCamposCartao({ dia_fechamento: '31', dia_vencimento: 1, limite: '12500.50' }), {});
});

test('permite prefixo de campo para contextos aninhados', () => {
  assert.deepEqual(validarCamposCartao({}, 'cartao.'), {
    'cartao.dia_fechamento': 'Dia de fechamento é obrigatório para cartão de crédito.',
    'cartao.dia_vencimento': 'Dia de vencimento é obrigatório para cartão de crédito.',
    'cartao.limite': 'Limite é obrigatório para cartão de crédito.'
  });
});
