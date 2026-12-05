const router = require('express').Router();

router.use(require('./listar'));
router.use(require('./modelo-importacao'));
router.use(require('./importar'));
router.use(require('./exportar'));
router.use(require('./obter'));
router.use(require('./criar'));
router.use(require('./atualizar'));
router.use(require('./excluir'));

module.exports = router;
