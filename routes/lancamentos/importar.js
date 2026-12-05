const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const logger = require('../../utils/logger');
const Categoria = require('../../models/Categoria');
const FonteDestino = require('../../models/FonteDestino');
const { parseCsv } = require('../../utils/csv');
const { gerarModelo, validarLinhas, normalizarNome } = require('../../utils/importacaoLancamentos');
const { lerXlsx } = require('../../utils/xlsx');
const Lancamento = require('../../models/Lancamento');
const { criarImportacaoLancamentoService } = require('../../services/importacaoLancamentoService');

const importacaoService = criarImportacaoLancamentoService({ Lancamento, normalizarNome });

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

    const resultado = await importacaoService.importar(req.auth.id, validos);
    return res.status(201).json({
      importados: resultado.importados,
      lancamentos: resultado.quantidade,
      categoriasCriadas: resultado.categoriasCriadas,
      fontesCriadas: resultado.fontesCriadas
    });
  } catch (e) {
    logger.error(e, req);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
});

module.exports = router;
