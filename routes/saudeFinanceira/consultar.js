const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const saudeFinanceiraService = require('../../services/saudeFinanceiraService');

router.get('/', async (req, res) => {
  try {
    const resultado = await saudeFinanceiraService.consultar(req.auth.id);
    return res.json(resultado);
  } catch (error) {
    logger.error(error, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
