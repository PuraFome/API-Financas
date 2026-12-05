const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const FonteDestino = require('../../models/FonteDestino');

const TIPOS_VALIDOS = ['renda', 'conta', 'cartao_credito'];

function validarCamposCartao(body, prefix = '') {
  const campos = {};
  const { dia_fechamento, dia_vencimento, limite } = body;

  if (dia_fechamento === undefined || dia_fechamento === null || dia_fechamento === '') {
    campos[prefix + 'dia_fechamento'] = 'Dia de fechamento é obrigatório para cartão de crédito.';
  } else if (!Number.isInteger(Number(dia_fechamento)) || Number(dia_fechamento) < 1 || Number(dia_fechamento) > 31) {
    campos[prefix + 'dia_fechamento'] = 'Dia de fechamento deve ser inteiro entre 1 e 31.';
  }

  if (dia_vencimento === undefined || dia_vencimento === null || dia_vencimento === '') {
    campos[prefix + 'dia_vencimento'] = 'Dia de vencimento é obrigatório para cartão de crédito.';
  } else if (!Number.isInteger(Number(dia_vencimento)) || Number(dia_vencimento) < 1 || Number(dia_vencimento) > 31) {
    campos[prefix + 'dia_vencimento'] = 'Dia de vencimento deve ser inteiro entre 1 e 31.';
  }

  if (limite === undefined || limite === null || limite === '') {
    campos[prefix + 'limite'] = 'Limite é obrigatório para cartão de crédito.';
  } else {
    const limiteNum = Number(limite);
    if (Number.isNaN(limiteNum) || limiteNum <= 0) {
      campos[prefix + 'limite'] = 'Limite deve ser número maior que zero.';
    }
  }

  return campos;
}

// [Critério 5] CRUD de fontes/destinos: tipo, campos obrigatórios de cartão, duplicidade e exclusão.
// GET /fontes-destinos

router.delete('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }

  const fonte = await FonteDestino.buscarPorId(id, req.auth.id);
  if (!fonte) {
    return res.status(404).json({ erro: 'Fonte/destino não encontrado.' });
  }

  const temLancamentos = await FonteDestino.contarLancamentos(id, req.auth.id);
  if (temLancamentos > 0) {
    return res.status(409).json({ erro: 'Não é possível excluir: existem lançamentos vinculados a esta fonte/destino.' });
  }

  const affected = await FonteDestino.excluir(id, req.auth.id);
  if (affected === 0) {
    return res.status(404).json({ erro: 'Fonte/destino não encontrado.' });
  }
  return res.status(204).send();
});

module.exports = router;
