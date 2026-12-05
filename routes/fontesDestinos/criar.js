const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const FonteDestino = require('../../models/FonteDestino');
const { positiveMoney, optionalBoolean, isObject } = require('../../utils/validation');
const { validarCamposCartao } = require('../../utils/fonteDestinoValidation');

const TIPOS_VALIDOS = ['renda', 'conta', 'cartao_credito'];

// [Critério 5] CRUD de fontes/destinos: tipo, campos obrigatórios de cartão, duplicidade e exclusão.
// GET /fontes-destinos

router.post('/', async (req, res) => {
  if (!isObject(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { body: 'Envie um objeto JSON.' } });
  }
  const { nome, tipo, dia_fechamento, dia_vencimento, limite, reserva } = req.body;
  const campos = {};

  if (typeof nome !== 'string' || !nome.trim()) {
    campos.nome = 'Nome é obrigatório.';
  } else if (nome.trim().length > 60) {
    campos.nome = 'Nome deve ter no máximo 60 caracteres.';
  }

  if (!tipo || !TIPOS_VALIDOS.includes(tipo)) {
    campos.tipo = 'Tipo é obrigatório e deve ser renda, conta ou cartao_credito.';
  }
  if (!optionalBoolean(reserva)) campos.reserva = 'reserva deve ser booleano.';

  if (tipo === 'cartao_credito') {
    Object.assign(campos, validarCamposCartao(req.body));
  }

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  const nomeNorm = nome.trim();
  const ehCartao = tipo === 'cartao_credito';

  try {
    const fonte = await FonteDestino.criar({
      usuarioId: req.auth.id,
      nome: nomeNorm,
      tipo,
      dia_fechamento: ehCartao ? Number(dia_fechamento) : null,
      dia_vencimento: ehCartao ? Number(dia_vencimento) : null,
      limite: ehCartao ? positiveMoney(limite) : null,
      reserva: reserva === undefined ? false : reserva
    });
    return res.status(201).json(fonte);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'Fonte/destino já cadastrado.', campos: { nome: 'Já existe uma fonte/destino com este nome.' } });
    }
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
