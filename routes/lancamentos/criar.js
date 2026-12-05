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

router.post('/', async (req, res) => {
  const { tipo, descricao, valor, data, categoriaId, fonteDestinoId, parcelas } = req.body || {};
  const campos = {};

  if (!tipo || !TIPOS_VALIDOS.includes(tipo)) {
    campos.tipo = 'Tipo é obrigatório e deve ser entrada ou saida.';
  }

  if (!descricao || !descricao.trim()) {
    campos.descricao = 'Descrição é obrigatória.';
  } else if (descricao.trim().length > 120) {
    campos.descricao = 'Descrição deve ter no máximo 120 caracteres.';
  }

  if (valor === undefined || valor === null || valor === '') {
    campos.valor = 'Valor é obrigatório.';
  } else {
    const valorNum = Number(valor);
    if (Number.isNaN(valorNum) || valorNum <= 0) {
      campos.valor = 'Valor deve ser número maior que zero.';
    }
  }

  if (!data || !ehDataValida(data)) {
    campos.data = 'Data é obrigatória e deve ser uma data válida no formato AAAA-MM-DD.';
  }

  if (categoriaId === undefined || categoriaId === null || categoriaId === '') {
    campos.categoriaId = 'categoriaId é obrigatório.';
  } else {
    const catId = parseInt(categoriaId, 10);
    if (!Number.isInteger(catId) || catId <= 0) {
      campos.categoriaId = 'categoriaId deve ser inteiro positivo.';
    }
  }

  if (fonteDestinoId === undefined || fonteDestinoId === null || fonteDestinoId === '') {
    campos.fonteDestinoId = 'fonteDestinoId é obrigatório.';
  } else {
    const fonteId = parseInt(fonteDestinoId, 10);
    if (!Number.isInteger(fonteId) || fonteId <= 0) {
      campos.fonteDestinoId = 'fonteDestinoId deve ser inteiro positivo.';
    }
  }

  let parcelasFinal = 1;
  if (parcelas !== undefined && parcelas !== null && parcelas !== '') {
    const par = parseInt(parcelas, 10);
    if (!Number.isInteger(par) || par < 1 || par > 48) {
      campos.parcelas = 'parcelas deve ser inteiro entre 1 e 48.';
    } else {
      parcelasFinal = par;
    }
  }

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  const categoria = await Categoria.buscarPorId(parseInt(categoriaId, 10), req.auth.id);
  if (!categoria) {
    return res.status(404).json({ erro: 'Categoria não encontrada.' });
  }
  if (categoria.tipo !== tipo) {
    return res.status(400).json({
      erro: 'Dados inválidos.',
      campos: {
        categoriaId: tipo === 'saida'
          ? 'A categoria informada é de entrada, mas o lançamento é de saída.'
          : 'A categoria informada é de saída, mas o lançamento é de entrada.'
      }
    });
  }

  const fonte = await FonteDestino.buscarPorId(parseInt(fonteDestinoId, 10), req.auth.id);
  if (!fonte) {
    return res.status(404).json({ erro: 'Fonte/destino não encontrado.' });
  }
  if (parcelasFinal > 1 && tipo !== 'saida') {
    return res.status(400).json({
      erro: 'Dados inválidos.',
      campos: { parcelas: 'Parcelamento só é permitido para lançamentos do tipo saida.' }
    });
  }
  if (parcelasFinal > 1 && fonte.tipo !== 'cartao_credito') {
    return res.status(400).json({
      erro: 'Dados inválidos.',
      campos: { parcelas: 'Parcelamento só é permitido para fontes do tipo cartao_credito.' }
    });
  }

  try {
    const resultado = await Lancamento.criar({
      usuarioId: req.auth.id,
      tipo,
      descricao: descricao.trim(),
      valor: Number(valor),
      data,
      categoriaId: parseInt(categoriaId, 10),
      fonteDestinoId: parseInt(fonteDestinoId, 10),
      parcelas: parcelasFinal
    });
    return res.status(201).json(resultado);
  } catch (e) {
    if (e.code === 'ER_NO_REFERENCED_ROW_2' || e.code === 'ER_NO_REFERENCED_ROW') {
      return res.status(404).json({ erro: 'Categoria ou fonte/destino não encontrado.' });
    }
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
