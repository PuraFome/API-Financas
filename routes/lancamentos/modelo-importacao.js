const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Categoria = require('../../models/Categoria');
const FonteDestino = require('../../models/FonteDestino');
const { gerarModelo } = require('../../utils/importacaoLancamentos');
const { gerarModeloXlsx } = require('../../utils/xlsx');

router.get('/importar/modelo', async (req, res) => {
  const formato = String(req.query.formato || 'xlsx').toLowerCase();

  if (formato === 'csv') {
    const csv = gerarModelo();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="modelo-lancamentos.csv"');
    return res.send('\uFEFF' + csv);
  }

  try {
    const [categorias, fontes] = await Promise.all([
      Categoria.listar(req.auth.id),
      FonteDestino.listar(req.auth.id)
    ]);
    const buffer = gerarModeloXlsx({ categorias, fontes });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="modelo-lancamentos.xlsx"');
    return res.send(buffer);
  } catch (e) {
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
