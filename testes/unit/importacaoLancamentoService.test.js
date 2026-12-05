const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { criarImportacaoLancamentoService } = require('../../services/importacaoLancamentoService');

describe('services/importacaoLancamentoService', () => {
  test('deduplica categorias e fontes novas e preserva referências existentes', async () => {
    let persistencia;
    const service = criarImportacaoLancamentoService({
      normalizarNome: nome => nome.toLowerCase(),
      Lancamento: {
        importarComRecursos: async (usuarioId, dados) => {
          persistencia = { usuarioId, ...dados };
          return { quantidade: 3, categoriasCriadas: dados.categorias.length, fontesCriadas: dados.fontes.length };
        }
      }
    });
    const validos = [
      { tipo: 'saida', descricao: 'A', valor: 10, data: '2026-12-01', categoriaNome: 'Nova', fonteNome: 'Banco', parcelas: 1 },
      { tipo: 'saida', descricao: 'B', valor: 20, data: '2026-12-02', categoriaNome: 'NOVA', fonteNome: 'BANCO', parcelas: 1 },
      { tipo: 'entrada', descricao: 'C', valor: 30, data: '2026-12-03', categoriaId: 42, categoriaNome: 'Salário', fonteDestinoId: 9, fonteNome: 'Conta', parcelas: 1 }
    ];

    const resultado = await service.importar(7, validos);
    assert.equal(resultado.importados, 3);
    assert.equal(resultado.categoriasCriadas, 1);
    assert.equal(resultado.fontesCriadas, 1);
    assert.equal(persistencia.usuarioId, 7);
    assert.equal(persistencia.itens[0].categoriaChave, 'nova|saida');
    assert.equal(persistencia.itens[1].fonteChave, 'banco');
    assert.equal(persistencia.itens[2].categoriaId, 42);
    assert.equal(persistencia.itens[2].fonteDestinoId, 9);
  });
});
