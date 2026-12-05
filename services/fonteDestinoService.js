const ErroDeDominio = require('./ErroDeDominio');
const { positiveMoney, optionalBoolean } = require('../utils/validation');
const { validarCamposCartao } = require('../utils/fonteDestinoValidation');

const TIPOS_VALIDOS = ['renda', 'conta', 'cartao_credito'];

function criarFonteDestinoService({ FonteDestino } = {}) {
  const model = () => FonteDestino || require('../models/FonteDestino');

  function validarNome(nome, campos) {
    if (typeof nome !== 'string' || !nome.trim()) {
      campos.nome = 'Nome é obrigatório.';
    } else if (nome.trim().length > 60) {
      campos.nome = 'Nome deve ter no máximo 60 caracteres.';
    }
  }

  function mapearErroPersistencia(error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return new ErroDeDominio(409, 'Fonte/destino já cadastrado.', {
        nome: 'Já existe uma fonte/destino com este nome.'
      });
    }
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return new ErroDeDominio(409, 'Não é possível excluir: existem lançamentos vinculados a esta fonte/destino.');
    }
    return error;
  }

  return {
    async criar(usuarioId, dados) {
      const { nome, tipo, reserva } = dados;
      const campos = {};
      validarNome(nome, campos);
      if (!tipo || !TIPOS_VALIDOS.includes(tipo)) {
        campos.tipo = 'Tipo é obrigatório e deve ser renda, conta ou cartao_credito.';
      }
      if (!optionalBoolean(reserva)) campos.reserva = 'reserva deve ser booleano.';
      if (tipo === 'cartao_credito') Object.assign(campos, validarCamposCartao(dados));
      if (Object.keys(campos).length) throw new ErroDeDominio(400, 'Dados inválidos.', campos);

      const ehCartao = tipo === 'cartao_credito';
      try {
        return await model().criar({
          usuarioId,
          nome: nome.trim(),
          tipo,
          dia_fechamento: ehCartao ? Number(dados.dia_fechamento) : null,
          dia_vencimento: ehCartao ? Number(dados.dia_vencimento) : null,
          limite: ehCartao ? positiveMoney(dados.limite) : null,
          reserva: reserva === undefined ? false : reserva
        });
      } catch (error) {
        throw mapearErroPersistencia(error);
      }
    },

    async atualizar(usuarioId, id, dados) {
      const { nome, tipo, dia_fechamento, dia_vencimento, limite, reserva } = dados;
      const campos = {};
      if (nome !== undefined) validarNome(nome, campos);
      if (tipo !== undefined && !TIPOS_VALIDOS.includes(tipo)) {
        campos.tipo = 'Tipo deve ser renda, conta ou cartao_credito.';
      }
      if (!optionalBoolean(reserva)) campos.reserva = 'reserva deve ser booleano.';
      if (Object.keys(campos).length) throw new ErroDeDominio(400, 'Dados inválidos.', campos);
      if (nome === undefined && tipo === undefined && dia_fechamento === undefined &&
          dia_vencimento === undefined && limite === undefined && reserva === undefined) {
        throw new ErroDeDominio(400, 'Dados inválidos.', { geral: 'Informe ao menos um campo para atualizar.' });
      }

      const atual = await model().buscarPorId(id, usuarioId);
      if (!atual) throw new ErroDeDominio(404, 'Fonte/destino não encontrado.');

      const novoTipo = tipo === undefined ? atual.tipo : tipo;
      const ehCartao = novoTipo === 'cartao_credito';
      if (ehCartao) {
        const camposCartao = validarCamposCartao({
          dia_fechamento: dia_fechamento !== undefined ? dia_fechamento : atual.dia_fechamento,
          dia_vencimento: dia_vencimento !== undefined ? dia_vencimento : atual.dia_vencimento,
          limite: limite !== undefined ? limite : atual.limite
        });
        if (Object.keys(camposCartao).length) {
          throw new ErroDeDominio(400, 'Dados inválidos.', camposCartao);
        }
      }

      if (tipo !== undefined && tipo !== atual.tipo && await model().contarLancamentos(id, usuarioId) > 0) {
        throw new ErroDeDominio(409, 'Não é possível alterar o tipo: existem lançamentos vinculados a esta fonte/destino.');
      }

      const payload = {};
      if (nome !== undefined) payload.nome = nome.trim();
      if (tipo !== undefined) payload.tipo = tipo;
      if (dia_fechamento !== undefined) payload.dia_fechamento = ehCartao ? Number(dia_fechamento) : null;
      if (dia_vencimento !== undefined) payload.dia_vencimento = ehCartao ? Number(dia_vencimento) : null;
      if (limite !== undefined) payload.limite = ehCartao ? positiveMoney(limite) : null;
      if (reserva !== undefined) payload.reserva = reserva;
      if (!ehCartao) {
        payload.dia_fechamento = null;
        payload.dia_vencimento = null;
        payload.limite = null;
      }

      try {
        await model().atualizar(id, usuarioId, payload);
        const atualizada = await model().buscarPorId(id, usuarioId);
        if (!atualizada) throw new ErroDeDominio(404, 'Fonte/destino não encontrado.');
        return atualizada;
      } catch (error) {
        throw mapearErroPersistencia(error);
      }
    },

    async excluir(usuarioId, id) {
      const atual = await model().buscarPorId(id, usuarioId);
      if (!atual) throw new ErroDeDominio(404, 'Fonte/destino não encontrado.');
      if (await model().contarLancamentos(id, usuarioId) > 0) {
        throw new ErroDeDominio(409, 'Não é possível excluir: existem lançamentos vinculados a esta fonte/destino.');
      }

      try {
        const afetadas = await model().excluir(id, usuarioId);
        if (afetadas === 0) {
          if (!(await model().buscarPorId(id, usuarioId))) return;
          throw new Error('A fonte/destino permaneceu após a operação de exclusão.');
        }
      } catch (error) {
        throw mapearErroPersistencia(error);
      }
    }
  };
}

const servico = criarFonteDestinoService();
servico.criarFonteDestinoService = criarFonteDestinoService;
servico.ErroDeDominio = ErroDeDominio;

module.exports = servico;
