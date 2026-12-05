const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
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

router.get('/', async (req, res) => {
  const { inicio, fim, tipo, categoriaId, fonteDestinoId, pagina, grupo } = req.query;
  const campos = {};

  const { inicio: inicioDefault, fim: fimDefault } = getDefaultPeriod();
  // Ao filtrar por grupo de parcelamento, não aplica o período padrão: as parcelas podem estar em qualquer mês.
  const usarPeriodoDefault = !grupo;
  const inicioFinal = inicio || (usarPeriodoDefault ? inicioDefault : null);
  const fimFinal = fim || (usarPeriodoDefault ? fimDefault : null);

  if (inicio && !ehDataValida(inicio)) {
    campos.inicio = 'Data de início inválida. Use AAAA-MM-DD.';
  }
  if (fim && !ehDataValida(fim)) {
    campos.fim = 'Data de fim inválida. Use AAAA-MM-DD.';
  }
  if (inicioFinal && fimFinal && inicioFinal > fimFinal) {
    campos.periodo = 'Data de início deve ser anterior ou igual à data de fim.';
  }
  if (tipo && !TIPOS_VALIDOS.includes(tipo)) {
    campos.tipo = 'Tipo deve ser entrada ou saida.';
  }
  if (categoriaId !== undefined) {
    const catId = parseInt(categoriaId, 10);
    if (!Number.isInteger(catId) || catId <= 0) {
      campos.categoriaId = 'categoriaId deve ser inteiro positivo.';
    }
  }
  if (fonteDestinoId !== undefined) {
    const fonteId = parseInt(fonteDestinoId, 10);
    if (!Number.isInteger(fonteId) || fonteId <= 0) {
      campos.fonteDestinoId = 'fonteDestinoId deve ser inteiro positivo.';
    }
  }
  if (pagina !== undefined) {
    const pag = parseInt(pagina, 10);
    if (!Number.isInteger(pag) || pag < 1) {
      campos.pagina = 'pagina deve ser inteiro >= 1.';
    }
  }
  if (grupo !== undefined && grupo !== '' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(grupo)) {
    campos.grupo = 'grupo deve ser um UUID válido.';
  }

  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }

  const paginaFinal = pagina ? parseInt(pagina, 10) : 1;
  const resultado = await Lancamento.listar(req.auth.id, {
    inicio: inicioFinal,
    fim: fimFinal,
    tipo,
    categoriaId: categoriaId ? parseInt(categoriaId, 10) : undefined,
    fonteDestinoId: fonteDestinoId ? parseInt(fonteDestinoId, 10) : undefined,
    pagina: paginaFinal,
    grupo: grupo || undefined
  });

  const totalPaginas = resultado.total === 0 ? 0 : Math.ceil(resultado.total / 20);

  return res.status(200).json({
    periodo: { inicio: inicioFinal, fim: fimFinal },
    resumo: resultado.resumo,
    pagina: paginaFinal,
    totalPaginas,
    itens: resultado.itens
  });
});

module.exports = router;
