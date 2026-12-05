const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const config = require('../config');
const Usuario = require('../models/Usuario');

async function cadastrar({ nome, email, cpf, senha }) {
  const senhaHash = await bcrypt.hash(senha, config.bcryptRounds);
  return Usuario.cadastrar({ nome, email, cpf, senhaHash });
}

async function autenticar({ email, senha }) {
  const usuario = await Usuario.buscarPorEmail(email);
  if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) return null;

  const token = jwt.sign({ id: usuario.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  return {
    token,
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }
  };
}

module.exports = { cadastrar, autenticar };
