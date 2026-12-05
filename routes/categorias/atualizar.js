const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Categoria = require('../../models/Categoria');
const { positiveInteger, isObject } = require('../../utils/validation');

const TIPOS_VALIDOS = ['entrada', 'saida'];
const CLASSIFICACOES_VALIDAS = ['necessidade', 'desejo', 'poupanca'];

// [Critério 5] CRUD de categorias: valida tipo/classificação, duplicidade (409) e bloqueia exclusão com lançamentos.
// GET /categorias

router.put('/:id', async (req, res) => {
  const id = positiveInteger(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }

  if (!isObject(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { body: 'Envie um objeto JSON.' } });
  }
  const { nome, tipo, classificacao } = req.body;
  const campos = {};

  if (nome !== undefined) {
    if (typeof nome !== 'string' || !nome.trim()) {
      campos.nome = 'Nome é obrigatório.';
    } else if (nome.trim().length > 60) {
      campos.nome = 'Nome deve ter no máximo 60 caracteres.';
    }
  }

  if (tipo !== undefined) {
    if (!TIPOS_VALIDOS.includes(tipo)) {
      campos.tipo = 'Tipo deve ser entrada ou saida.';
    }
  }

  if (classificacao !== undefined) {
    if (classificacao !== null && !CLASSIFICACOES_VALIDAS.includes(classificacao)) {
      campos.classificacao = 'Classificação deve ser necessidade, desejo ou poupanca.';
    }
  }

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  if (nome === undefined && tipo === undefined && classificacao === undefined) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { geral: 'Informe ao menos um campo para atualizar.' } });
  }

  const categoriaAtual = await Categoria.buscarPorId(id, req.auth.id);
  if (!categoriaAtual) {
    return res.status(404).json({ erro: 'Categoria não encontrada.' });
  }

  const novoTipo = tipo !== undefined ? tipo : categoriaAtual.tipo;
  const novaClassificacao = classificacao !== undefined ? (novoTipo === 'entrada' ? null : classificacao) : categoriaAtual.classificacao;

  if (novoTipo === 'entrada' && novaClassificacao !== null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { classificacao: 'Entradas não podem ter classificação.' } });
  }

  if (tipo !== undefined && tipo !== categoriaAtual.tipo) {
    const temLancamentos = await Categoria.contarLancamentos(id, req.auth.id);
    if (temLancamentos > 0) {
      return res.status(409).json({ erro: 'Não é possível alterar o tipo: existem lançamentos vinculados a esta categoria.' });
    }
  }

  try {
    const payload = {};
    if (nome !== undefined) payload.nome = nome.trim();
    if (tipo !== undefined) payload.tipo = tipo;
    if (classificacao !== undefined) payload.classificacao = novaClassificacao;

    const affected = await Categoria.atualizar(id, req.auth.id, payload);
    if (affected === 0) {
      return res.status(404).json({ erro: 'Categoria não encontrada.' });
    }
    const atualizada = await Categoria.buscarPorId(id, req.auth.id);
    return res.status(200).json(atualizada);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'Categoria já cadastrada.', campos: { nome: 'Já existe uma categoria com este nome e tipo.' } });
    }
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
