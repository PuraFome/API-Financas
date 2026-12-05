const router = require('express').Router();

router.use(require('./cadastro'));
router.use(require('./login'));
router.use(require('./me'));
router.use(require('./perfil'));
router.use(require('./exportar'));
router.use(require('./excluir-conta'));

module.exports = router;
