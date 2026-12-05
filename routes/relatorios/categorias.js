const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Relatorio = require('../../models/Relatorio');
const { ehDataValida, periodoAnterior } = require('../../utils/datas');

// [Critérios 9-11] Relatórios: por categoria, por fonte/destino e faturas.

router.get('/categorias', async (req, res) => {
  const { inicio, fim } = req.query;
  const usuarioId = req.auth.id;

  if (!inicio || !fim) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { inicio: !inicio ? 'Obrigatório.' : undefined, fim: !fim ? 'Obrigatório.' : undefined } });
  }

  if (!ehDataValida(inicio) || !ehDataValida(fim)) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { inicio: !ehDataValida(inicio) ? 'Data inválida.' : undefined, fim: !ehDataValida(fim) ? 'Data inválida.' : undefined } });
  }

  if (inicio > fim) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { inicio: 'inicio não pode ser maior que fim.' } });
  }

  const periodoAnt = periodoAnterior(inicio, fim);

  try {
    const relatorio = await Relatorio.porCategoria(usuarioId, inicio, fim, periodoAnt.inicio, periodoAnt.fim);
    res.json({
      periodo: { inicio, fim },
      periodoAnterior: { inicio: periodoAnt.inicio, fim: periodoAnt.fim },
      saidas: relatorio.saidas,
      entradas: relatorio.entradas
    });
  } catch (e) {
    logger.error(e, req);
    res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
