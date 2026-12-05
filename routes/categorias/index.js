const router = require('express').Router();

router.use(require('./listar'));
router.use(require('./criar'));
router.use(require('./atualizar'));
router.use(require('./excluir'));

module.exports = router;
