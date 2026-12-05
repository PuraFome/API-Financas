const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const { positiveInteger } = require('../../utils/validation');
const Lancamento = require('../../models/Lancamento');
const Categoria = require('../../models/Categoria');
const FonteDestino = require('../../models/FonteDestino');
const { ehDataValida, hojeUTC, ultimoDiaDoMes } = require('../../utils/datas');
const { parseCsv } = require('../../utils/csv');
const { gerarModelo, validarLinhas, normalizarNome } = require('../../utils/importacaoLancamentos');
const { gerarModeloXlsx, lerXlsx, gerarXlsxSimples } = require('../../utils/xlsx');

const TIPOS_VALIDOS = ['entrada', 'saida'];

function getDefaultPeriod() {
  const hoje = hojeUTC();
  const [ano, mes] = hoje.split('-').map(Number);
  const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`;
  const fim = `${ano}-${String(mes).padStart(2, '0')}-${ultimoDiaDoMes(ano, mes - 1)}`;
  return { inicio, fim };
}

// [Critério 7] Filtros por query, paginação e resumo (entradas/saídas/saldo).
// GET /lancamentos

router.delete('/:id', async (req, res) => {
  const id = positiveInteger(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }

  const todasParcelas = req.query.todasParcelas === 'true';

  const affected = await Lancamento.excluir(id, req.auth.id, todasParcelas);
  if (affected === 0) {
    return res.status(404).json({ erro: 'Lançamento não encontrado.' });
  }

  return res.status(204).send();
});

module.exports = router;
