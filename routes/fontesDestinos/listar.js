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

router.get('/', async (req, res) => {
  const { tipo } = req.query;
  if (tipo && !TIPOS_VALIDOS.includes(tipo)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { tipo: 'Tipo deve ser renda, conta ou cartao_credito.' } });
  }
  const fontes = await FonteDestino.listar(req.auth.id, tipo);
  return res.status(200).json(fontes);
});

module.exports = router;
