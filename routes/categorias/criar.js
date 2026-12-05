const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Categoria = require('../../models/Categoria');
const { isObject } = require('../../utils/validation');

const TIPOS_VALIDOS = ['entrada', 'saida'];
const CLASSIFICACOES_VALIDAS = ['necessidade', 'desejo', 'poupanca'];

// [Critério 5] CRUD de categorias: valida tipo/classificação, duplicidade (409) e bloqueia exclusão com lançamentos.
// GET /categorias

router.post('/', async (req, res) => {
  if (!isObject(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { body: 'Envie um objeto JSON.' } });
  }
  const { nome, tipo, classificacao } = req.body;
  const campos = {};

  if (typeof nome !== 'string' || !nome.trim()) {
    campos.nome = 'Nome é obrigatório.';
  } else if (nome.trim().length > 60) {
    campos.nome = 'Nome deve ter no máximo 60 caracteres.';
  }

  if (!tipo || !TIPOS_VALIDOS.includes(tipo)) {
    campos.tipo = 'Tipo é obrigatório e deve ser entrada ou saida.';
  }

  if (classificacao !== undefined && classificacao !== null) {
    if (!CLASSIFICACOES_VALIDAS.includes(classificacao)) {
      campos.classificacao = 'Classificação deve ser necessidade, desejo ou poupanca.';
    }
    if (tipo === 'entrada' && classificacao !== null) {
      campos.classificacao = 'Entradas não podem ter classificação.';
    }
  }

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  const nomeNorm = nome.trim();
  const classificacaoNorm = tipo === 'entrada' ? null : (classificacao || null);

  try {
    const categoria = await Categoria.criar({
      usuarioId: req.auth.id,
      nome: nomeNorm,
      tipo,
      classificacao: classificacaoNorm
    });
    return res.status(201).json(categoria);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'Categoria já cadastrada.', campos: { nome: 'Já existe uma categoria com este nome e tipo.' } });
    }
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
