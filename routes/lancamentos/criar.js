const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const { ehDataValida } = require('../../utils/datas');
const lancamentoService = require('../../services/lancamentoService');
const { positiveInteger, integerInRange, positiveMoney, isObject } = require('../../utils/validation');

const TIPOS_VALIDOS = ['entrada', 'saida'];

router.post('/', async (req, res) => {
  if (!isObject(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { body: 'Envie um objeto JSON.' } });
  }
  const { tipo, descricao, valor, data, categoriaId, fonteDestinoId, parcelas } = req.body;
  const campos = {};

  if (!tipo || !TIPOS_VALIDOS.includes(tipo)) {
    campos.tipo = 'Tipo é obrigatório e deve ser entrada ou saida.';
  }

  if (typeof descricao !== 'string' || !descricao.trim()) {
    campos.descricao = 'Descrição é obrigatória.';
  } else if (descricao.trim().length > 120) {
    campos.descricao = 'Descrição deve ter no máximo 120 caracteres.';
  }

  if (valor === undefined || valor === null || valor === '') {
    campos.valor = 'Valor é obrigatório.';
  } else {
    if (positiveMoney(valor) === null) {
      campos.valor = 'Valor deve ser número maior que zero.';
    }
  }

  if (!data || !ehDataValida(data)) {
    campos.data = 'Data é obrigatória e deve ser uma data válida no formato AAAA-MM-DD.';
  }

  if (categoriaId === undefined || categoriaId === null || categoriaId === '') {
    campos.categoriaId = 'categoriaId é obrigatório.';
  } else {
    if (positiveInteger(categoriaId) === null) {
      campos.categoriaId = 'categoriaId deve ser inteiro positivo.';
    }
  }

  if (fonteDestinoId === undefined || fonteDestinoId === null || fonteDestinoId === '') {
    campos.fonteDestinoId = 'fonteDestinoId é obrigatório.';
  } else {
    if (positiveInteger(fonteDestinoId) === null) {
      campos.fonteDestinoId = 'fonteDestinoId deve ser inteiro positivo.';
    }
  }

  let parcelasFinal = 1;
  if (parcelas !== undefined && parcelas !== null && parcelas !== '') {
    const par = integerInRange(parcelas, 1, 48);
    if (par === null) {
      campos.parcelas = 'parcelas deve ser inteiro entre 1 e 48.';
    } else {
      parcelasFinal = par;
    }
  }

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  try {
    const resultado = await lancamentoService.criar({
      usuarioId: req.auth.id,
      tipo,
      descricao: descricao.trim(),
      valor: positiveMoney(valor),
      data,
      categoriaId: positiveInteger(categoriaId),
      fonteDestinoId: positiveInteger(fonteDestinoId),
      parcelas: parcelasFinal
    });
    return res.status(201).json(resultado);
  } catch (e) {
    if (e instanceof lancamentoService.ErroDeDominio) {
      return res.status(e.status).json({ erro: e.message, ...(e.campos ? { campos: e.campos } : {}) });
    }
    if (e.code === 'ER_NO_REFERENCED_ROW_2' || e.code === 'ER_NO_REFERENCED_ROW') {
      return res.status(404).json({ erro: 'Categoria ou fonte/destino não encontrado.' });
    }
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
