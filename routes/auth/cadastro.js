const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const { cpfValido } = require('../../utils/cpf');
const authService = require('../../services/authService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /auth/cadastro

router.post('/cadastro', async (req, res) => {
  const { nome, email, cpf, senha } = req.body || {};
  const campos = {};
  const nomeNorm = typeof nome === 'string' ? nome.trim() : '';
  const emailNorm = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cpfNorm = typeof cpf === 'string' ? cpf.replace(/\D/g, '') : '';

  // [Critério 1] Validações no servidor (nome, e-mail, CPF com dígitos verificadores, senha).
  // Validações
  if (!nomeNorm) {
    campos.nome = 'Nome é obrigatório.';
  }
  if (!emailNorm || !EMAIL_REGEX.test(emailNorm)) {
    campos.email = 'E-mail inválido.';
  }
  if (!cpfNorm || !cpfValido(cpfNorm)) {
    campos.cpf = 'CPF inválido.';
  }
  if (typeof senha !== 'string' || senha.length < 8 || !/[A-Za-z]/.test(senha) || !/[0-9]/.test(senha)) {
    campos.senha = 'Senha deve ter pelo menos 8 caracteres, com letra e número.';
  }

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  // [Critério 2] Normalização antes de gravar/buscar; UNIQUE do banco -> 409 indicando o campo.
  // Normalização
  try {
    const usuario = await authService.cadastrar({ nome: nomeNorm, email: emailNorm, cpf: cpfNorm, senha });
    return res.status(201).json(usuario);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      const mensagemSql = typeof e.sqlMessage === 'string' ? e.sqlMessage : '';
      const campo = mensagemSql.includes('uq_usuarios_cpf') ? 'cpf' : 'email';
      return res.status(409).json({ erro: 'Conflito.', campos: { [campo]: `${campo === 'cpf' ? 'CPF' : 'E-mail'} já cadastrado.` } });
    }
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
