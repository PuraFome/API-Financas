const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const categoriaService = require('../../services/categoriaService');
const ErroDeDominio = require('../../services/ErroDeDominio');
const { isObject } = require('../../utils/validation');

router.post('/', async (req, res) => {
  if (!isObject(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { body: 'Envie um objeto JSON.' } });
  }

  try {
    const categoria = await categoriaService.criar(req.auth.id, req.body);
    return res.status(201).json(categoria);
  } catch (error) {
    if (error instanceof ErroDeDominio) {
      return res.status(error.status).json({ erro: error.message, ...(error.campos ? { campos: error.campos } : {}) });
    }
    logger.error(error, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
