const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const { positiveInteger } = require('../../utils/validation');
const Lancamento = require('../../models/Lancamento');

router.get('/:id', async (req, res) => {
  const id = positiveInteger(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }

  const lancamento = await Lancamento.buscarPorId(id, req.auth.id);
  if (!lancamento) {
    return res.status(404).json({ erro: 'Lançamento não encontrado.' });
  }

  return res.status(200).json(lancamento);
});

module.exports = router;
