const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const senhas = require('../../utils/senhas');
const Usuario = require('../../models/Usuario');
const Privacy = require('../../models/Privacy');
const protegerRota = require('../../middleware/auth');

router.delete('/me', protegerRota, async (req, res) => {
  const senha = req.body && req.body.senha;
  if (typeof senha !== 'string' || senha.length === 0 || !senhas.senhaDentroDoLimite(senha)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { senha: 'Confirme sua senha para excluir a conta.' } });
  }

  try {
    const usuario = await Usuario.buscarPorIdComSenha(req.auth.id);
    if (!usuario || !(await senhas.verificarSenha(senha, usuario.senha_hash))) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }
    await Privacy.excluirUsuario(req.auth.id);
    return res.status(204).end();
  } catch (err) {
    logger.error(err, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
