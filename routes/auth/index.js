const router = require('express').Router();

router.use(require('./cadastro'));
router.use(require('./login'));
router.use(require('./me'));

module.exports = router;
