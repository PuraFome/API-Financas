class ErroDeDominio extends Error {
  constructor(status, message, campos) {
    super(message);
    this.name = 'ErroDeDominio';
    this.status = status;
    this.campos = campos;
  }
}

function criarLancamentoService(dependencias = {}) {
  const lancamentos = () => dependencias.Lancamento || require('../models/Lancamento');
  const categorias = () => dependencias.Categoria || require('../models/Categoria');
  const fontes = () => dependencias.FonteDestino || require('../models/FonteDestino');

  async function buscarReferencias(usuarioId, tipo, categoriaId, fonteDestinoId, parcelas) {
    const categoria = await categorias().buscarPorId(categoriaId, usuarioId);
    if (!categoria) throw new ErroDeDominio(404, 'Categoria não encontrada.');
    if (categoria.tipo !== tipo) {
      throw new ErroDeDominio(400, 'Dados inválidos.', {
        categoriaId: tipo === 'saida'
          ? 'A categoria informada é de entrada, mas o lançamento é de saída.'
          : 'A categoria informada é de saída, mas o lançamento é de entrada.'
      });
    }

    const fonte = await fontes().buscarPorId(fonteDestinoId, usuarioId);
    if (!fonte) throw new ErroDeDominio(404, 'Fonte/destino não encontrado.');
    if (parcelas > 1 && tipo !== 'saida') {
      throw new ErroDeDominio(400, 'Dados inválidos.', {
        parcelas: 'Parcelamento só é permitido para lançamentos do tipo saida.'
      });
    }
    if (parcelas > 1 && fonte.tipo !== 'cartao_credito') {
      throw new ErroDeDominio(400, 'Dados inválidos.', {
        parcelas: 'Parcelamento só é permitido para fontes do tipo cartao_credito.'
      });
    }
    return { categoria, fonte };
  }

  return {
    async criar(dados) {
      await buscarReferencias(
        dados.usuarioId,
        dados.tipo,
        dados.categoriaId,
        dados.fonteDestinoId,
        dados.parcelas
      );
      return lancamentos().criar(dados);
    },

    async atualizar(usuarioId, id, payload) {
      const atual = await lancamentos().buscarPorId(id, usuarioId);
      if (!atual) throw new ErroDeDominio(404, 'Lançamento não encontrado.');

      const tipo = payload.tipo === undefined ? atual.tipo : payload.tipo;
      const categoriaId = payload.categoria_id === undefined ? atual.categoria.id : payload.categoria_id;
      const fonteDestinoId = payload.fonte_destino_id === undefined
        ? atual.fonteDestino.id
        : payload.fonte_destino_id;
      const parcelas = atual.parcela ? Number(atual.parcela.split('/')[1]) : 1;

      await buscarReferencias(usuarioId, tipo, categoriaId, fonteDestinoId, parcelas);
      await lancamentos().atualizar(id, usuarioId, payload);
      const atualizado = await lancamentos().buscarPorId(id, usuarioId);
      if (!atualizado) throw new ErroDeDominio(404, 'Lançamento não encontrado.');
      return atualizado;
    }
  };
}

const servico = criarLancamentoService();
servico.criarLancamentoService = criarLancamentoService;
servico.ErroDeDominio = ErroDeDominio;

module.exports = servico;
