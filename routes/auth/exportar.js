const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Privacy = require('../../models/Privacy');
const protegerRota = require('../../middleware/auth');

router.get('/exportacao', protegerRota, async (req, res) => {
  try {
    const dados = await Privacy.exportarUsuario(req.auth.id);
    if (!dados) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="meus-dados.json"');
    return res.status(200).json(dados);
  } catch (err) {
    logger.error(err, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
