const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { criarLancamentoService } = require('../../services/lancamentoService');

function criarDependencias(overrides = {}) {
  const chamadas = { criar: [], atualizar: [] };
  const categoria = { id: 7, tipo: 'saida' };
  const fonte = { id: 9, tipo: 'cartao_credito' };
  const atual = {
    id: 3,
    tipo: 'saida',
    categoria: { id: 7 },
    fonteDestino: { id: 9 },
    parcela: '1/3'
  };
  const deps = {
    Lancamento: {
      criar: async data => { chamadas.criar.push(data); return { id: 10 }; },
      buscarPorId: async () => atual,
      atualizar: async (id, usuarioId, payload) => { chamadas.atualizar.push({ id, usuarioId, payload }); return 1; }
    },
    Categoria: { buscarPorId: async () => categoria },
    FonteDestino: { buscarPorId: async () => fonte }
  };
  for (const [nome, implementacao] of Object.entries(overrides)) {
    Object.assign(deps[nome], implementacao);
  }
  return { service: criarLancamentoService(deps), chamadas };
}

describe('services/lancamentoService', () => {
  test('valida relacionamentos da conta antes de criar lançamento', async () => {
    const { service, chamadas } = criarDependencias({
      Categoria: { buscarPorId: async (id, usuarioId) => {
        assert.equal(id, 7);
        assert.equal(usuarioId, 22);
        return { id, tipo: 'saida' };
      } }
    });
    const result = await service.criar({
      usuarioId: 22, tipo: 'saida', descricao: 'Mercado', valor: 50,
      data: '2026-12-01', categoriaId: 7, fonteDestinoId: 9, parcelas: 2
    });
    assert.deepEqual(result, { id: 10 });
    assert.equal(chamadas.criar.length, 1);
  });

  test('não persiste se a categoria não pertence à conta', async () => {
    const { service, chamadas } = criarDependencias({ Categoria: { buscarPorId: async () => null } });
    await assert.rejects(service.criar({
      usuarioId: 22, tipo: 'saida', categoriaId: 7, fonteDestinoId: 9, parcelas: 1
    }), error => error.name === 'ErroDeDominio' && error.status === 404);
    assert.equal(chamadas.criar.length, 0);
  });

  test('não aceita categoria de entrada em lançamento de saída', async () => {
    const { service, chamadas } = criarDependencias({ Categoria: { buscarPorId: async () => ({ tipo: 'entrada' }) } });
    await assert.rejects(service.criar({
      usuarioId: 22, tipo: 'saida', categoriaId: 7, fonteDestinoId: 9, parcelas: 1
    }), error => error.name === 'ErroDeDominio' && error.status === 400 && Boolean(error.campos.categoriaId));
    assert.equal(chamadas.criar.length, 0);
  });

  test('não permite converter parcela existente em entrada', async () => {
    const { service, chamadas } = criarDependencias({ Categoria: { buscarPorId: async () => ({ tipo: 'entrada' }) } });
    await assert.rejects(
      service.atualizar(22, 3, { tipo: 'entrada' }),
      error => error.name === 'ErroDeDominio' && error.status === 400 && Boolean(error.campos.parcelas)
    );
    assert.equal(chamadas.atualizar.length, 0);
  });

  test('retorna 404 sem atualizar lançamento de outra conta', async () => {
    const { service, chamadas } = criarDependencias({ Lancamento: { buscarPorId: async () => null } });
    await assert.rejects(
      service.atualizar(22, 3, { descricao: 'Alterado' }),
      error => error.name === 'ErroDeDominio' && error.status === 404
    );
    assert.equal(chamadas.atualizar.length, 0);
  });

  test('aceita atualização sem alteração quando o banco retorna zero linhas modificadas', async () => {
    const existente = {
      id: 3, descricao: 'Original', tipo: 'saida', categoria: { id: 7 },
      fonteDestino: { id: 9 }, parcela: '1/3'
    };
    const { service } = criarDependencias({
      Lancamento: {
        atualizar: async () => 0,
        buscarPorId: async () => existente
      }
    });
    const result = await service.atualizar(22, 3, { descricao: 'Original' });
    assert.equal(result, existente);
  });
});
