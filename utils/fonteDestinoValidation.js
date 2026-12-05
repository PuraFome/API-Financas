const { integerInRange, positiveMoney } = require('./validation');

function validarCamposCartao(body, prefix = '') {
  const campos = {};
  const { dia_fechamento, dia_vencimento, limite } = body;

  if (dia_fechamento === undefined || dia_fechamento === null || dia_fechamento === '') {
    campos[`${prefix}dia_fechamento`] = 'Dia de fechamento é obrigatório para cartão de crédito.';
  } else if (integerInRange(dia_fechamento, 1, 31) === null) {
    campos[`${prefix}dia_fechamento`] = 'Dia de fechamento deve ser inteiro entre 1 e 31.';
  }

  if (dia_vencimento === undefined || dia_vencimento === null || dia_vencimento === '') {
    campos[`${prefix}dia_vencimento`] = 'Dia de vencimento é obrigatório para cartão de crédito.';
  } else if (integerInRange(dia_vencimento, 1, 31) === null) {
    campos[`${prefix}dia_vencimento`] = 'Dia de vencimento deve ser inteiro entre 1 e 31.';
  }

  if (limite === undefined || limite === null || limite === '') {
    campos[`${prefix}limite`] = 'Limite é obrigatório para cartão de crédito.';
  } else if (positiveMoney(limite) === null) {
    campos[`${prefix}limite`] = 'Limite deve ser número maior que zero.';
  }

  return campos;
}

module.exports = { validarCamposCartao };
