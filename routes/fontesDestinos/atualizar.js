const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const fonteDestinoService = require('../../services/fonteDestinoService');
const ErroDeDominio = require('../../services/ErroDeDominio');
const { positiveInteger, isObject } = require('../../utils/validation');

router.put('/:id', async (req, res) => {
  const id = positiveInteger(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }
  if (!isObject(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { body: 'Envie um objeto JSON.' } });
  }

  try {
    const atualizada = await fonteDestinoService.atualizar(req.auth.id, id, req.body);
    return res.status(200).json(atualizada);
  } catch (error) {
    if (error instanceof ErroDeDominio) {
      return res.status(error.status).json({ erro: error.message, ...(error.campos ? { campos: error.campos } : {}) });
    }
    logger.error(error, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
