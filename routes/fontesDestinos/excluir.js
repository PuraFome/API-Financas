const createAsyncRouter = require('../../utils/asyncRouter');
const router = createAsyncRouter();
const FonteDestino = require('../../models/FonteDestino');
const { positiveInteger } = require('../../utils/validation');

router.delete('/:id', async (req, res) => {
  const id = positiveInteger(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'Dados inválidos.', campos: { id: 'ID inválido.' } });
  }

  const fonte = await FonteDestino.buscarPorId(id, req.auth.id);
  if (!fonte) {
    return res.status(404).json({ erro: 'Fonte/destino não encontrado.' });
  }

  const temLancamentos = await FonteDestino.contarLancamentos(id, req.auth.id);
  if (temLancamentos > 0) {
    return res.status(409).json({ erro: 'Não é possível excluir: existem lançamentos vinculados a esta fonte/destino.' });
  }

  const affected = await FonteDestino.excluir(id, req.auth.id);
  if (affected === 0) {
    return res.status(404).json({ erro: 'Fonte/destino não encontrado.' });
  }
  return res.status(204).send();
});

module.exports = router;
