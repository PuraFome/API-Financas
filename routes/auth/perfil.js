const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Usuario = require('../../models/Usuario');
const protegerRota = require('../../middleware/auth');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.patch('/me', protegerRota, async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const campos = {};
  const atualizacoes = {};

  const desconhecidos = Object.keys(body).filter(campo => !['nome', 'email'].includes(campo));
  if (desconhecidos.length) campos.body = 'Somente nome e email podem ser alterados.';

  if (Object.hasOwn(body, 'nome')) {
    const nome = typeof body.nome === 'string' ? body.nome.trim() : '';
    if (!nome || nome.length > 120) campos.nome = 'Informe um nome com até 120 caracteres.';
    else atualizacoes.nome = nome;
  }

  if (Object.hasOwn(body, 'email')) {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(email) || email.length > 160) campos.email = 'Informe um e-mail válido com até 160 caracteres.';
    else atualizacoes.email = email;
  }
  if (!Object.keys(body).length) campos.body = 'Informe nome e/ou email para alterar.';
  if (Object.keys(campos).length) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  try {
    const usuario = await Usuario.actualizarPerfil(req.auth.id, atualizacoes);
    if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    return res.status(200).json(usuario);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'Conflito.', campos: { email: 'E-mail já cadastrado.' } });
    }
    logger.error(err, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
