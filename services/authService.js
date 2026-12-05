const jwt = require('jsonwebtoken');
const config = require('../config');
const Usuario = require('../models/Usuario');
const senhas = require('../utils/senhas');

async function cadastrar({ nome, email, senha }) {
  const senhaHash = await senhas.criarHash(senha);
  return Usuario.cadastrar({ nome, email, senhaHash });
}

async function autenticar({ email, senha }) {
  const usuario = await Usuario.buscarPorEmail(email);
  if (!usuario || !(await senhas.verificarSenha(senha, usuario.senha_hash))) return null;

  if (senhas.precisaAtualizarHash(usuario.senha_hash)) {
    const senhaHash = await senhas.criarHash(senha);
    await Usuario.atualizarSenhaHash(usuario.id, usuario.senha_hash, senhaHash);
  }

  const token = jwt.sign({ id: usuario.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  return {
    token,
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }
  };
}

module.exports = { cadastrar, autenticar };
