const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const fonteDestinoService = require('../../services/fonteDestinoService');
const ErroDeDominio = require('../../services/ErroDeDominio');
const { isObject } = require('../../utils/validation');

router.post('/', async (req, res) => {
  if (!isObject(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { body: 'Envie um objeto JSON.' } });
  }

  try {
    const fonte = await fonteDestinoService.criar(req.auth.id, req.body);
    return res.status(201).json(fonte);
  } catch (error) {
    if (error instanceof ErroDeDominio) {
      return res.status(error.status).json({ erro: error.message, ...(error.campos ? { campos: error.campos } : {}) });
    }
    logger.error(error, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
