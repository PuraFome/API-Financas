const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const FonteDestino = require('../../models/FonteDestino');
const { positiveInteger, integerInRange, positiveMoney, optionalBoolean, isObject } = require('../../utils/validation');

const TIPOS_VALIDOS = ['renda', 'conta', 'cartao_credito'];

function validarCamposCartao(body, prefix = '') {
  const campos = {};
  const { dia_fechamento, dia_vencimento, limite } = body;

  if (dia_fechamento === undefined || dia_fechamento === null || dia_fechamento === '') {
    campos[prefix + 'dia_fechamento'] = 'Dia de fechamento é obrigatório para cartão de crédito.';
  } else if (integerInRange(dia_fechamento, 1, 31) === null) {
    campos[prefix + 'dia_fechamento'] = 'Dia de fechamento deve ser inteiro entre 1 e 31.';
  }

  if (dia_vencimento === undefined || dia_vencimento === null || dia_vencimento === '') {
    campos[prefix + 'dia_vencimento'] = 'Dia de vencimento é obrigatório para cartão de crédito.';
  } else if (integerInRange(dia_vencimento, 1, 31) === null) {
    campos[prefix + 'dia_vencimento'] = 'Dia de vencimento deve ser inteiro entre 1 e 31.';
  }

  if (limite === undefined || limite === null || limite === '') {
    campos[prefix + 'limite'] = 'Limite é obrigatório para cartão de crédito.';
  } else {
    if (positiveMoney(limite) === null) {
      campos[prefix + 'limite'] = 'Limite deve ser número maior que zero.';
    }
  }

  return campos;
}

// [Critério 5] CRUD de fontes/destinos: tipo, campos obrigatórios de cartão, duplicidade e exclusão.
// GET /fontes-destinos

router.put('/:id', async (req, res) => {
  const id = positiveInteger(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }

  if (!isObject(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { body: 'Envie um objeto JSON.' } });
  }
  const { nome, tipo, dia_fechamento, dia_vencimento, limite, reserva } = req.body;
  const campos = {};

  if (nome !== undefined) {
    if (typeof nome !== 'string' || !nome.trim()) {
      campos.nome = 'Nome é obrigatório.';
    } else if (nome.trim().length > 60) {
      campos.nome = 'Nome deve ter no máximo 60 caracteres.';
    }
  }

  if (tipo !== undefined && !TIPOS_VALIDOS.includes(tipo)) {
    campos.tipo = 'Tipo deve ser renda, conta ou cartao_credito.';
  }
  if (!optionalBoolean(reserva)) campos.reserva = 'reserva deve ser booleano.';

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  if (nome === undefined && tipo === undefined && dia_fechamento === undefined && dia_vencimento === undefined && limite === undefined && reserva === undefined) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { geral: 'Informe ao menos um campo para atualizar.' } });
  }

  const fonteAtual = await FonteDestino.buscarPorId(id, req.auth.id);
  if (!fonteAtual) {
    return res.status(404).json({ erro: 'Fonte/destino não encontrado.' });
  }

  const novoTipo = tipo !== undefined ? tipo : fonteAtual.tipo;
  const ehCartaoNovo = novoTipo === 'cartao_credito';

  if (ehCartaoNovo) {
    const mergedBody = {
      dia_fechamento: dia_fechamento !== undefined ? dia_fechamento : fonteAtual.dia_fechamento,
      dia_vencimento: dia_vencimento !== undefined ? dia_vencimento : fonteAtual.dia_vencimento,
      limite: limite !== undefined ? limite : fonteAtual.limite
    };
    const camposCartao = validarCamposCartao(mergedBody);
    if (Object.keys(camposCartao).length > 0) {
      return res.status(400).json({ erro: 'Dados inválidos.', campos: camposCartao });
    }
  }

  if (tipo !== undefined && tipo !== fonteAtual.tipo) {
    const temLancamentos = await FonteDestino.contarLancamentos(id, req.auth.id);
    if (temLancamentos > 0) {
      return res.status(409).json({ erro: 'Não é possível alterar o tipo: existem lançamentos vinculados a esta fonte/destino.' });
    }
  }

  const payload = {};
  if (nome !== undefined) payload.nome = nome.trim();
  if (tipo !== undefined) payload.tipo = tipo;
  if (dia_fechamento !== undefined) payload.dia_fechamento = ehCartaoNovo ? Number(dia_fechamento) : null;
  if (dia_vencimento !== undefined) payload.dia_vencimento = ehCartaoNovo ? Number(dia_vencimento) : null;
  if (limite !== undefined) payload.limite = ehCartaoNovo ? positiveMoney(limite) : null;
  if (reserva !== undefined) payload.reserva = reserva;

  if (!ehCartaoNovo) {
    payload.dia_fechamento = null;
    payload.dia_vencimento = null;
    payload.limite = null;
  }

  try {
    const affected = await FonteDestino.atualizar(id, req.auth.id, payload);
    if (affected === 0) {
      return res.status(404).json({ erro: 'Fonte/destino não encontrado.' });
    }
    const atualizada = await FonteDestino.buscarPorId(id, req.auth.id);
    return res.status(200).json(atualizada);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'Fonte/destino já cadastrado.', campos: { nome: 'Já existe uma fonte/destino com este nome.' } });
    }
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
