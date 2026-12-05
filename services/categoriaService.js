const ErroDeDominio = require('./ErroDeDominio');

const TIPOS_VALIDOS = ['entrada', 'saida'];
const CLASSIFICACOES_VALIDAS = ['necessidade', 'desejo', 'poupanca'];

function criarCategoriaService({ Categoria } = {}) {
  const model = () => Categoria || require('../models/Categoria');

  function validarNome(nome, campos) {
    if (typeof nome !== 'string' || !nome.trim()) {
      campos.nome = 'Nome é obrigatório.';
    } else if (nome.trim().length > 60) {
      campos.nome = 'Nome deve ter no máximo 60 caracteres.';
    }
  }

  function mapearErroPersistencia(error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return new ErroDeDominio(409, 'Categoria já cadastrada.', {
        nome: 'Já existe uma categoria com este nome e tipo.'
      });
    }
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return new ErroDeDominio(409, 'Não é possível excluir: existem lançamentos vinculados a esta categoria.');
    }
    return error;
  }

  return {
    async criar(usuarioId, dados) {
      const { nome, tipo, classificacao } = dados;
      const campos = {};
      validarNome(nome, campos);

      if (!tipo || !TIPOS_VALIDOS.includes(tipo)) {
        campos.tipo = 'Tipo é obrigatório e deve ser entrada ou saida.';
      }
      if (classificacao !== undefined && classificacao !== null) {
        if (!CLASSIFICACOES_VALIDAS.includes(classificacao)) {
          campos.classificacao = 'Classificação deve ser necessidade, desejo ou poupanca.';
        }
        if (tipo === 'entrada') {
          campos.classificacao = 'Entradas não podem ter classificação.';
        }
      }
      if (Object.keys(campos).length) throw new ErroDeDominio(400, 'Dados inválidos.', campos);

      try {
        return await model().criar({
          usuarioId,
          nome: nome.trim(),
          tipo,
          classificacao: tipo === 'entrada' ? null : (classificacao || null)
        });
      } catch (error) {
        throw mapearErroPersistencia(error);
      }
    },

    async atualizar(usuarioId, id, dados) {
      const { nome, tipo, classificacao } = dados;
      const campos = {};
      if (nome !== undefined) validarNome(nome, campos);
      if (tipo !== undefined && !TIPOS_VALIDOS.includes(tipo)) {
        campos.tipo = 'Tipo deve ser entrada ou saida.';
      }
      if (classificacao !== undefined && classificacao !== null && !CLASSIFICACOES_VALIDAS.includes(classificacao)) {
        campos.classificacao = 'Classificação deve ser necessidade, desejo ou poupanca.';
      }
      if (Object.keys(campos).length) throw new ErroDeDominio(400, 'Dados inválidos.', campos);
      if (nome === undefined && tipo === undefined && classificacao === undefined) {
        throw new ErroDeDominio(400, 'Dados inválidos.', { geral: 'Informe ao menos um campo para atualizar.' });
      }

      const atual = await model().buscarPorId(id, usuarioId);
      if (!atual) throw new ErroDeDominio(404, 'Categoria não encontrada.');

      const novoTipo = tipo === undefined ? atual.tipo : tipo;
      const novaClassificacao = classificacao === undefined
        ? atual.classificacao
        : (novoTipo === 'entrada' ? null : classificacao);
      if (novoTipo === 'entrada' && novaClassificacao !== null) {
        throw new ErroDeDominio(400, 'Dados inválidos.', {
          classificacao: 'Entradas não podem ter classificação.'
        });
      }

      if (tipo !== undefined && tipo !== atual.tipo && await model().contarLancamentos(id, usuarioId) > 0) {
        throw new ErroDeDominio(409, 'Não é possível alterar o tipo: existem lançamentos vinculados a esta categoria.');
      }

      const payload = {};
      if (nome !== undefined) payload.nome = nome.trim();
      if (tipo !== undefined) payload.tipo = tipo;
      if (classificacao !== undefined) payload.classificacao = novaClassificacao;

      try {
        await model().atualizar(id, usuarioId, payload);
        const atualizada = await model().buscarPorId(id, usuarioId);
        if (!atualizada) throw new ErroDeDominio(404, 'Categoria não encontrada.');
        return atualizada;
      } catch (error) {
        throw mapearErroPersistencia(error);
      }
    },

    async excluir(usuarioId, id) {
      const atual = await model().buscarPorId(id, usuarioId);
      if (!atual) throw new ErroDeDominio(404, 'Categoria não encontrada.');
      if (await model().contarLancamentos(id, usuarioId) > 0) {
        throw new ErroDeDominio(409, 'Não é possível excluir: existem lançamentos vinculados a esta categoria.');
      }

      try {
        const afetadas = await model().excluir(id, usuarioId);
        if (afetadas === 0) {
          if (!(await model().buscarPorId(id, usuarioId))) return;
          throw new Error('A categoria permaneceu após a operação de exclusão.');
        }
      } catch (error) {
        throw mapearErroPersistencia(error);
      }
    }
  };
}

const servico = criarCategoriaService();
servico.criarCategoriaService = criarCategoriaService;
servico.ErroDeDominio = ErroDeDominio;

module.exports = servico;
