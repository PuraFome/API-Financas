const normalizarNomePadrao = require('../utils/importacaoLancamentos').normalizarNome;

function criarImportacaoLancamentoService({ Lancamento, normalizarNome = normalizarNomePadrao }) {
  return {
    async importar(usuarioId, validos) {
      const categoriasNovas = new Map();
      const fontesNovas = new Map();

      for (const item of validos) {
        if (!item.categoriaId) {
          const chave = `${normalizarNome(item.categoriaNome)}|${item.tipo}`;
          if (!categoriasNovas.has(chave)) {
            categoriasNovas.set(chave, { chave, nome: item.categoriaNome, tipo: item.tipo });
          }
        }
        if (!item.fonteDestinoId) {
          const chave = normalizarNome(item.fonteNome);
          if (!fontesNovas.has(chave)) {
            fontesNovas.set(chave, { chave, nome: item.fonteNome });
          }
        }
      }

      const itens = validos.map(item => ({
        tipo: item.tipo,
        descricao: item.descricao,
        valor: item.valor,
        data: item.data,
        categoriaId: item.categoriaId,
        categoriaChave: item.categoriaId ? undefined : `${normalizarNome(item.categoriaNome)}|${item.tipo}`,
        fonteDestinoId: item.fonteDestinoId,
        fonteChave: item.fonteDestinoId ? undefined : normalizarNome(item.fonteNome),
        parcelas: item.parcelas
      }));

      const resultado = await Lancamento.importarComRecursos(usuarioId, {
        categorias: [...categoriasNovas.values()],
        fontes: [...fontesNovas.values()],
        itens
      });
      return { importados: itens.length, ...resultado };
    }
  };
}

module.exports = { criarImportacaoLancamentoService };
