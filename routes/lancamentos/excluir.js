const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const { positiveInteger } = require('../../utils/validation');
const Lancamento = require('../../models/Lancamento');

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
