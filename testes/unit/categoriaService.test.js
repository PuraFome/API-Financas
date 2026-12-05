const test = require('node:test');
const assert = require('node:assert/strict');
const { criarCategoriaService } = require('../../services/categoriaService');
const ErroDeDominio = require('../../services/ErroDeDominio');

function dependencias(overrides = {}) {
  const chamada = { criar: [], atualizar: [], excluir: 0 };
  const categoria = { id: 8, nome: 'Alimentação', tipo: 'saida', classificacao: 'necessidade' };
  const Categoria = {
    criar: async dados => { chamada.criar.push(dados); return { id: 1, ...dados }; },
    buscarPorId: async () => categoria,
    contarLancamentos: async () => 0,
    atualizar: async (...dados) => { chamada.atualizar.push(dados); return 1; },
    excluir: async () => { chamada.excluir += 1; return 1; },
    ...overrides
  };
  if (overrides.atualizar) {
    const atualizar = overrides.atualizar;
    Categoria.atualizar = async (...dados) => {
      chamada.atualizar.push(dados);
      return atualizar(...dados);
    };
  }
  return { service: criarCategoriaService({ Categoria }), chamada, categoria };
}

test('criar normaliza nome e remove classificação de categorias de entrada', async () => {
  const { service, chamada } = dependencias();
  await service.criar(12, { nome: '  Salário  ', tipo: 'entrada', classificacao: null });
  assert.deepEqual(chamada.criar, [{ usuarioId: 12, nome: 'Salário', tipo: 'entrada', classificacao: null }]);
});

test('criar retorna erro de domínio para dados inválidos e nomes duplicados', async () => {
  const { service } = dependencias({ criar: async () => { throw { code: 'ER_DUP_ENTRY' }; } });
  await assert.rejects(service.criar(12, { nome: ' ', tipo: 'saida' }), error => {
    assert.ok(error instanceof ErroDeDominio);
    assert.equal(error.status, 400);
    assert.ok(error.campos.nome);
    return true;
  });
  await assert.rejects(service.criar(12, { nome: 'Casa', tipo: 'saida' }), error => error.status === 409);
});

test('atualizar trata PUT sem mudança como sucesso quando o registro continua existindo', async () => {
  const { service, chamada, categoria } = dependencias({ atualizar: async () => 0 });
  const resultado = await service.atualizar(12, 8, { nome: categoria.nome });
  assert.equal(resultado, categoria);
  assert.deepEqual(chamada.atualizar, [[8, 12, { nome: 'Alimentação' }]]);
});

test('atualizar bloqueia mudança de tipo com lançamentos vinculados', async () => {
  const { service, chamada } = dependencias({ contarLancamentos: async () => 2 });
  await assert.rejects(service.atualizar(12, 8, { tipo: 'entrada', classificacao: null }), error => error.status === 409);
  assert.equal(chamada.atualizar.length, 0);
});

test('excluir bloqueia vínculos e traduz conflito de chave estrangeira concorrente', async () => {
  const vinculado = dependencias({ contarLancamentos: async () => 1 });
  await assert.rejects(vinculado.service.excluir(12, 8), error => error.status === 409);
  assert.equal(vinculado.chamada.excluir, 0);

  const corrida = dependencias({ excluir: async () => { throw { code: 'ER_ROW_IS_REFERENCED_2' }; } });
  await assert.rejects(corrida.service.excluir(12, 8), error => error.status === 409);
});

test('atualizar e excluir devolvem 404 quando a categoria não existe', async () => {
  const { service } = dependencias({ buscarPorId: async () => undefined });
  await assert.rejects(service.atualizar(12, 99, { nome: 'Nova' }), error => error.status === 404);
  await assert.rejects(service.excluir(12, 99), error => error.status === 404);
});
