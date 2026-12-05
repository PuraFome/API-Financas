const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Lancamento = require('../../models/Lancamento');
const { ehDataValida } = require('../../utils/datas');
const { gerarXlsxSimples } = require('../../utils/xlsx');
const { positiveInteger } = require('../../utils/validation');

const TIPOS_VALIDOS = ['entrada', 'saida'];

router.get('/exportar', async (req, res) => {
  const { inicio, fim, tipo, categoriaId, fonteDestinoId } = req.query;
  const campos = {};

  if (inicio && !ehDataValida(inicio)) {
    campos.inicio = 'Data de início inválida. Use AAAA-MM-DD.';
  }
  if (fim && !ehDataValida(fim)) {
    campos.fim = 'Data de fim inválida. Use AAAA-MM-DD.';
  }
  if (inicio && fim && inicio > fim) {
    campos.periodo = 'Data de início deve ser anterior ou igual à data de fim.';
  }
  if (tipo && !TIPOS_VALIDOS.includes(tipo)) {
    campos.tipo = 'Tipo deve ser entrada ou saida.';
  }
  const categoriaIdNum = categoriaId === undefined || categoriaId === '' ? undefined : positiveInteger(categoriaId);
  const fonteDestinoIdNum = fonteDestinoId === undefined || fonteDestinoId === '' ? undefined : positiveInteger(fonteDestinoId);
  if (categoriaId !== undefined && categoriaId !== '' && categoriaIdNum === null) {
    campos.categoriaId = 'categoriaId deve ser inteiro positivo.';
  }
  if (fonteDestinoId !== undefined && fonteDestinoId !== '' && fonteDestinoIdNum === null) {
    campos.fonteDestinoId = 'fonteDestinoId deve ser inteiro positivo.';
  }

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  try {
    const itens = await Lancamento.listarTodos(req.auth.id, {
      inicio,
      fim,
      tipo,
      categoriaId: categoriaIdNum,
      fonteDestinoId: fonteDestinoIdNum
    });

    const linhas = itens.map((item) => [
      item.data,
      item.tipo === 'entrada' ? 'Entrada' : 'Saída',
      item.descricao,
      item.categoria.nome,
      item.fonteDestino.nome,
      item.parcela || '',
      item.valor
    ]);

    const buffer = gerarXlsxSimples({
      nomeAba: 'Lançamentos',
      cabecalho: ['Data', 'Tipo', 'Descrição', 'Categoria', 'Fonte/Destino', 'Parcela', 'Valor'],
      linhas,
      tipos: { 0: 'data', 6: 'numero' }
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="lancamentos.xlsx"');
    return res.send(buffer);
  } catch (e) {
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
