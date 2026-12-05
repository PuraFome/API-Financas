const router = require('express').Router();

router.use(require('./categorias'));
router.use(require('./fontes-destinos'));
router.use(require('./faturas'));

module.exports = router;
