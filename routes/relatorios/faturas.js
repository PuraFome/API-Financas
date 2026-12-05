const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Relatorio = require('../../models/Relatorio');
const { ehDataValida, periodoAnterior } = require('../../utils/datas');

// [Critérios 9-11] Relatórios: por categoria, por fonte/destino e faturas.

router.get('/faturas', async (req, res) => {
  const { meses, cartaoId } = req.query;
  const usuarioId = req.auth.id;

  const mesesNum = meses === undefined ? 3 : Number(meses);
  if (!Number.isInteger(mesesNum) || mesesNum < 1 || mesesNum > 12) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { meses: 'Deve ser inteiro entre 1 e 12.' } });
  }

  const cartaoIdNum = cartaoId === undefined || cartaoId === '' ? undefined : parseInt(cartaoId, 10);
  if (cartaoId !== undefined && cartaoId !== '' && (!Number.isInteger(cartaoIdNum) || cartaoIdNum <= 0)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { cartaoId: 'cartaoId deve ser inteiro positivo.' } });
  }

  try {
    const relatorio = await Relatorio.faturas(usuarioId, mesesNum, cartaoIdNum);
    res.json(relatorio);
  } catch (e) {
    logger.error(e, req);
    res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
