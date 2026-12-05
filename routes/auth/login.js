const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const authService = require('../../services/authService');
const senhas = require('../../utils/senhas');

// POST /auth/cadastro

router.post('/login', async (req, res) => {
  const { email, senha } = req.body || {};
  if (typeof email !== 'string' || typeof senha !== 'string' || !email.trim() || !senha || !senhas.senhaDentroDoLimite(senha)) {
    return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
  }

  try {
    const resultado = await authService.autenticar({ email: email.trim().toLowerCase(), senha });
    if (!resultado) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }
    return res.status(200).json(resultado);
  } catch (e) {
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
