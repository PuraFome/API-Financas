const test = require('node:test');
const assert = require('node:assert/strict');
const { criarFonteDestinoService } = require('../../services/fonteDestinoService');
const ErroDeDominio = require('../../services/ErroDeDominio');

function dependencias(overrides = {}) {
  const chamadas = { criar: [], atualizar: [], excluir: 0 };
  const fonte = {
    id: 5,
    nome: 'Cartão',
    tipo: 'cartao_credito',
    dia_fechamento: 10,
    dia_vencimento: 20,
    limite: '5000.00',
    reserva: false
  };
  const FonteDestino = {
    criar: async dados => { chamadas.criar.push(dados); return { id: 6, ...dados }; },
    buscarPorId: async () => fonte,
    contarLancamentos: async () => 0,
    atualizar: async (...dados) => { chamadas.atualizar.push(dados); return 1; },
    excluir: async () => { chamadas.excluir += 1; return 1; },
    ...overrides
  };
  if (overrides.atualizar) {
    const atualizar = overrides.atualizar;
    FonteDestino.atualizar = async (...dados) => {
      chamadas.atualizar.push(dados);
      return atualizar(...dados);
    };
  }
  return { service: criarFonteDestinoService({ FonteDestino }), chamadas, fonte };
}

test('criar normaliza cartão, converte valores e define reserva como false por padrão', async () => {
  const { service, chamadas } = dependencias();
  await service.criar(3, {
    nome: '  Cartão novo  ', tipo: 'cartao_credito',
    dia_fechamento: '10', dia_vencimento: 20, limite: '2500.50'
  });
  assert.deepEqual(chamadas.criar, [{
    usuarioId: 3, nome: 'Cartão novo', tipo: 'cartao_credito',
    dia_fechamento: 10, dia_vencimento: 20, limite: 2500.5, reserva: false
  }]);
});

test('criar rejeita campos inválidos e traduz nome duplicado', async () => {
  const { service } = dependencias({ criar: async () => { throw { code: 'ER_DUP_ENTRY' }; } });
  await assert.rejects(service.criar(3, { nome: 'Cartão', tipo: 'cartao_credito' }), error => {
    assert.ok(error instanceof ErroDeDominio);
    assert.equal(error.status, 400);
    assert.ok(error.campos.limite);
    return true;
  });
  await assert.rejects(service.criar(3, { nome: 'Conta', tipo: 'conta' }), error => error.status === 409);
});

test('atualizar aceita no-op do banco e devolve a fonte ainda existente', async () => {
  const { service, chamadas, fonte } = dependencias({ atualizar: async () => 0 });
  const resultado = await service.atualizar(3, 5, { nome: fonte.nome });
  assert.equal(resultado, fonte);
  assert.deepEqual(chamadas.atualizar, [[5, 3, { nome: 'Cartão' }]]);
});

test('mudar cartão para conta limpa campos específicos quando não há lançamentos', async () => {
  const { service, chamadas } = dependencias();
  await service.atualizar(3, 5, { tipo: 'conta' });
  assert.deepEqual(chamadas.atualizar, [[5, 3, {
    tipo: 'conta', dia_fechamento: null, dia_vencimento: null, limite: null
  }]]);
});

test('bloqueia mudança de tipo se houver lançamentos vinculados', async () => {
  const { service, chamadas } = dependencias({ contarLancamentos: async () => 1 });
  await assert.rejects(service.atualizar(3, 5, { tipo: 'conta' }), error => error.status === 409);
  assert.equal(chamadas.atualizar.length, 0);
});

test('excluir bloqueia vínculos e traduz conflito de chave estrangeira concorrente', async () => {
  const vinculado = dependencias({ contarLancamentos: async () => 1 });
  await assert.rejects(vinculado.service.excluir(3, 5), error => error.status === 409);
  const corrida = dependencias({ excluir: async () => { throw { code: 'ER_ROW_IS_REFERENCED_2' }; } });
  await assert.rejects(corrida.service.excluir(3, 5), error => error.status === 409);
});

test('atualizar e excluir retornam 404 quando a fonte não existe', async () => {
  const { service } = dependencias({ buscarPorId: async () => undefined });
  await assert.rejects(service.atualizar(3, 99, { nome: 'Nova' }), error => error.status === 404);
  await assert.rejects(service.excluir(3, 99), error => error.status === 404);
});
