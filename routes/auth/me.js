const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Usuario = require('../../models/Usuario');
const protegerRota = require('../../middleware/auth');

router.get('/me', protegerRota, async (req, res) => {
  try {
    const usuario = await Usuario.buscarPorId(req.auth.id);
    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }
    return res.status(200).json(usuario);
  } catch (e) {
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
