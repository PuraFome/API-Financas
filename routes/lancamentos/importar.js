const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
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

router.post('/importar', async (req, res) => {
  const body = req.body;
  const vazio = Buffer.isBuffer(body) ? body.length === 0 : !(typeof body === 'string' && body.trim());

  if (vazio) {
    return res.status(400).json({
      erro: 'Arquivo vazio.',
      campos: { arquivo: 'Envie um arquivo CSV ou Excel (.xlsx) com pelo menos um lançamento.' }
    });
  }

  let linhas;
  try {
    if (Buffer.isBuffer(body)) {
      linhas = lerXlsx(body);
    } else if (typeof body === 'string') {
      linhas = parseCsv(body);
    } else {
      return res.status(400).json({
        erro: 'Formato não suportado.',
        campos: { arquivo: 'Envie um arquivo CSV ou Excel (.xlsx).' }
      });
    }
  } catch (e) {
    return res.status(400).json({
      erro: 'Não foi possível ler o arquivo.',
      campos: { arquivo: 'Arquivo inválido ou corrompido.' }
    });
  }

  try {
    const [categorias, fontes] = await Promise.all([
      Categoria.listar(req.auth.id),
      FonteDestino.listar(req.auth.id)
    ]);

    const categoriasPorNome = new Map();
    for (const categoria of categorias) {
      const chave = normalizarNome(categoria.nome);
      if (!categoriasPorNome.has(chave)) {
        categoriasPorNome.set(chave, []);
      }
      categoriasPorNome.get(chave).push(categoria);
    }

    const fontesPorNome = new Map();
    for (const fonte of fontes) {
      fontesPorNome.set(normalizarNome(fonte.nome), fonte);
    }

    const { erros, validos } = validarLinhas(linhas, { categoriasPorNome, fontesPorNome });

    if (erros.length > 0) {
      return res.status(400).json({
        erro: `Importação cancelada: ${erros.length} erro(s) encontrado(s).`,
        linhas: erros
      });
    }

    if (validos.length === 0) {
      return res.status(400).json({
        erro: 'Nenhum lançamento para importar.',
        campos: { arquivo: 'O arquivo não contém lançamentos válidos.' }
      });
    }

    const chaveCategoria = (nome, tipo) => `${normalizarNome(nome)}|${tipo}`;

    const categoriasCriadas = new Map();
    for (const item of validos) {
      if (item.categoriaId) {
        continue;
      }
      const chave = chaveCategoria(item.categoriaNome, item.tipo);
      if (categoriasCriadas.has(chave)) {
        continue;
      }
      const criada = await Categoria.criar({
        usuarioId: req.auth.id,
        nome: item.categoriaNome,
        tipo: item.tipo,
        classificacao: null
      });
      categoriasCriadas.set(chave, criada.id);
    }

    const fontesCriadas = new Map();
    for (const item of validos) {
      if (item.fonteDestinoId) {
        continue;
      }
      const chave = normalizarNome(item.fonteNome);
      if (fontesCriadas.has(chave)) {
        continue;
      }
      const criada = await FonteDestino.criar({
        usuarioId: req.auth.id,
        nome: item.fonteNome,
        tipo: 'conta',
        dia_fechamento: null,
        dia_vencimento: null,
        limite: null,
        reserva: false
      });
      fontesCriadas.set(chave, criada.id);
    }

    const itens = validos.map((item) => ({
      tipo: item.tipo,
      descricao: item.descricao,
      valor: item.valor,
      data: item.data,
      categoriaId: item.categoriaId || categoriasCriadas.get(chaveCategoria(item.categoriaNome, item.tipo)),
      fonteDestinoId: item.fonteDestinoId || fontesCriadas.get(normalizarNome(item.fonteNome)),
      parcelas: item.parcelas
    }));

    const resultado = await Lancamento.criarEmLote(req.auth.id, itens);
    return res.status(201).json({
      importados: itens.length,
      lancamentos: resultado.quantidade,
      categoriasCriadas: categoriasCriadas.size,
      fontesCriadas: fontesCriadas.size
    });
  } catch (e) {
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
