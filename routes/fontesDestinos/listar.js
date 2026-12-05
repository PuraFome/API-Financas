const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const FonteDestino = require('../../models/FonteDestino');

const TIPOS_VALIDOS = ['renda', 'conta', 'cartao_credito'];

router.get('/', async (req, res) => {
  const { tipo } = req.query;
  if (tipo && !TIPOS_VALIDOS.includes(tipo)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { tipo: 'Tipo deve ser renda, conta ou cartao_credito.' } });
  }
  const fontes = await FonteDestino.listar(req.auth.id, tipo);
  return res.status(200).json(fontes);
});

module.exports = router;
