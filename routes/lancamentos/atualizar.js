const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Lancamento = require('../../models/Lancamento');
const Categoria = require('../../models/Categoria');
const FonteDestino = require('../../models/FonteDestino');
const { ehDataValida, hojeUTC, ultimoDiaDoMes } = require('../../utils/datas');
const { parseCsv } = require('../../utils/csv');
const { gerarModelo, validarLinhas, normalizarNome } = require('../../utils/importacaoLancamentos');
const { gerarModeloXlsx, lerXlsx, gerarXlsxSimples } = require('../../utils/xlsx');
const { positiveInteger, positiveMoney, isObject } = require('../../utils/validation');

const TIPOS_VALIDOS = ['entrada', 'saida'];

function getDefaultPeriod() {
  const hoje = hojeUTC();
  const [ano, mes] = hoje.split('-').map(Number);
  const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`;
  const fim = `${ano}-${String(mes).padStart(2, '0')}-${ultimoDiaDoMes(ano, mes - 1)}`;
  return { inicio, fim };
}

// [Critério 7] Filtros por query, paginação e resumo (entradas/saídas/saldo).
// GET /lancamentos

router.put('/:id', async (req, res) => {
  const id = positiveInteger(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }

  if (!isObject(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { body: 'Envie um objeto JSON.' } });
  }
  const { tipo, descricao, valor, data, categoriaId, fonteDestinoId } = req.body;
  const campos = {};

  if (tipo !== undefined && !TIPOS_VALIDOS.includes(tipo)) {
    campos.tipo = 'Tipo deve ser entrada ou saida.';
  }

  if (descricao !== undefined) {
    if (typeof descricao !== 'string' || !descricao.trim()) {
      campos.descricao = 'Descrição é obrigatória.';
    } else if (descricao.trim().length > 120) {
      campos.descricao = 'Descrição deve ter no máximo 120 caracteres.';
    }
  }

  if (valor !== undefined) {
    if (valor === null || valor === '') {
      campos.valor = 'Valor é obrigatório.';
    } else {
      if (positiveMoney(valor) === null) {
        campos.valor = 'Valor deve ser número maior que zero.';
      }
    }
  }

  if (data !== undefined && !ehDataValida(data)) {
    campos.data = 'Data deve ser uma data válida no formato AAAA-MM-DD.';
  }

  if (categoriaId !== undefined) {
    if (categoriaId === null || categoriaId === '') {
      campos.categoriaId = 'categoriaId é obrigatório.';
    } else {
      if (positiveInteger(categoriaId) === null) {
        campos.categoriaId = 'categoriaId deve ser inteiro positivo.';
      }
    }
  }

  if (fonteDestinoId !== undefined) {
    if (fonteDestinoId === null || fonteDestinoId === '') {
      campos.fonteDestinoId = 'fonteDestinoId é obrigatório.';
    } else {
      if (positiveInteger(fonteDestinoId) === null) {
        campos.fonteDestinoId = 'fonteDestinoId deve ser inteiro positivo.';
      }
    }
  }

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  const lancamentoAtual = await Lancamento.buscarPorId(id, req.auth.id);
  if (!lancamentoAtual) {
    return res.status(404).json({ erro: 'Lançamento não encontrado.' });
  }

  const novoTipo = tipo !== undefined ? tipo : lancamentoAtual.tipo;
  const novaCategoriaId = categoriaId !== undefined ? positiveInteger(categoriaId) : lancamentoAtual.categoria.id;
  const novaFonteId = fonteDestinoId !== undefined ? positiveInteger(fonteDestinoId) : lancamentoAtual.fonteDestino.id;

  const categoria = await Categoria.buscarPorId(novaCategoriaId, req.auth.id);
  if (!categoria) {
    return res.status(404).json({ erro: 'Categoria não encontrada.' });
  }
  if (categoria.tipo !== novoTipo) {
    return res.status(400).json({
      erro: 'Dados inválidos.',
      campos: {
        categoriaId: novoTipo === 'saida'
          ? 'A categoria informada é de entrada, mas o lançamento é de saída.'
          : 'A categoria informada é de saída, mas o lançamento é de entrada.'
      }
    });
  }

  const fonte = await FonteDestino.buscarPorId(novaFonteId, req.auth.id);
  if (!fonte) {
    return res.status(404).json({ erro: 'Fonte/destino não encontrado.' });
  }
  if (lancamentoAtual.parcela && lancamentoAtual.parcela.includes('/')) {
    const [, totalParcelas] = lancamentoAtual.parcela.split('/');
    if (parseInt(totalParcelas, 10) > 1 && fonte.tipo !== 'cartao_credito') {
      return res.status(400).json({
        erro: 'Dados inválidos.',
        campos: { fonteDestinoId: 'Parcelamento só é permitido para fontes do tipo cartao_credito.' }
      });
    }
  }

  const payload = {};
  if (tipo !== undefined) payload.tipo = tipo;
  if (descricao !== undefined) payload.descricao = descricao.trim();
  if (valor !== undefined) payload.valor = positiveMoney(valor);
  if (data !== undefined) payload.data = data;
  if (categoriaId !== undefined) payload.categoria_id = positiveInteger(categoriaId);
  if (fonteDestinoId !== undefined) payload.fonte_destino_id = positiveInteger(fonteDestinoId);

  if (Object.keys(payload).length === 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { geral: 'Informe ao menos um campo para atualizar.' } });
  }

  try {
    const affected = await Lancamento.atualizar(id, req.auth.id, payload);
    if (affected === 0) {
      return res.status(404).json({ erro: 'Lançamento não encontrado.' });
    }
    const atualizado = await Lancamento.buscarPorId(id, req.auth.id);
    return res.status(200).json(atualizado);
  } catch (e) {
    if (e.code === 'ER_NO_REFERENCED_ROW_2' || e.code === 'ER_NO_REFERENCED_ROW') {
      return res.status(404).json({ erro: 'Categoria ou fonte/destino não encontrado.' });
    }
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
