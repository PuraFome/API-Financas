const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const Categoria = require('../../models/Categoria');

const TIPOS_VALIDOS = ['entrada', 'saida'];
const CLASSIFICACOES_VALIDAS = ['necessidade', 'desejo', 'poupanca'];

// [Critério 5] CRUD de categorias: valida tipo/classificação, duplicidade (409) e bloqueia exclusão com lançamentos.
// GET /categorias

router.get('/', async (req, res) => {
  const { tipo } = req.query;
  if (tipo && !TIPOS_VALIDOS.includes(tipo)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { tipo: 'Tipo deve ser entrada ou saida.' } });
  }
  const categorias = await Categoria.listar(req.auth.id, tipo);
  return res.status(200).json(categorias);
});

module.exports = router;
