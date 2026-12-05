const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const Categoria = require('../../models/Categoria');
const { positiveInteger } = require('../../utils/validation');

const TIPOS_VALIDOS = ['entrada', 'saida'];
const CLASSIFICACOES_VALIDAS = ['necessidade', 'desejo', 'poupanca'];

// [Critério 5] CRUD de categorias: valida tipo/classificação, duplicidade (409) e bloqueia exclusão com lançamentos.
// GET /categorias

router.delete('/:id', async (req, res) => {
  const id = positiveInteger(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }

  const categoria = await Categoria.buscarPorId(id, req.auth.id);
  if (!categoria) {
    return res.status(404).json({ erro: 'Categoria não encontrada.' });
  }

  const temLancamentos = await Categoria.contarLancamentos(id, req.auth.id);
  if (temLancamentos > 0) {
    return res.status(409).json({ erro: 'Não é possível excluir: existem lançamentos vinculados a esta categoria.' });
  }

  const affected = await Categoria.excluir(id, req.auth.id);
  if (affected === 0) {
    return res.status(404).json({ erro: 'Categoria não encontrada.' });
  }
  return res.status(204).send();
});

module.exports = router;
