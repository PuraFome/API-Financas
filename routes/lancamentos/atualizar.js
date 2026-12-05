const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const { ehDataValida } = require('../../utils/datas');
const lancamentoService = require('../../services/lancamentoService');
const { positiveInteger, positiveMoney, isObject } = require('../../utils/validation');

const TIPOS_VALIDOS = ['entrada', 'saida'];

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
    const atualizado = await lancamentoService.atualizar(req.auth.id, id, payload);
    return res.status(200).json(atualizado);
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
