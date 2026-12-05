const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const fonteDestinoService = require('../../services/fonteDestinoService');
const ErroDeDominio = require('../../services/ErroDeDominio');
const { positiveInteger } = require('../../utils/validation');

router.delete('/:id', async (req, res) => {
  const id = positiveInteger(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }

  try {
    await fonteDestinoService.excluir(req.auth.id, id);
    return res.status(204).end();
  } catch (error) {
    if (error instanceof ErroDeDominio) {
      return res.status(error.status).json({ erro: error.message, ...(error.campos ? { campos: error.campos } : {}) });
    }
    logger.error(error, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
