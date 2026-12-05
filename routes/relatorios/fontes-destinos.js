const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Relatorio = require('../../models/Relatorio');
const { ehDataValida, periodoAnterior } = require('../../utils/datas');

// [Critérios 9-11] Relatórios: por categoria, por fonte/destino e faturas.

router.get('/fontes-destinos', async (req, res) => {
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

  try {
    const relatorio = await Relatorio.porFonteDestino(usuarioId, inicio, fim);
    res.json({
      periodo: { inicio, fim },
      entradas: relatorio.entradas,
      saidas: relatorio.saidas,
      contas: relatorio.contas
    });
  } catch (e) {
    logger.error(e, req);
    res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
