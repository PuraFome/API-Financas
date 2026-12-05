const config = require('./config');

const express = require('express');
const cors = require('./middleware/cors');
const security = require('./middleware/security');
const rateLimit = require('./middleware/rateLimit');
const protegerRota = require('./middleware/auth');
const Health = require('./models/Health');
const logger = require('./utils/logger');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxyHops);
app.use(security);
app.use(cors);

// In-process throttling is appropriate for this single-instance MVP. A scaled
// deployment should replace the shared state with a distributed store.
app.use('/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Muitas tentativas. Aguarde antes de tentar novamente.'
}));
app.use('/auth/cadastro', rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Limite de cadastros atingido. Tente novamente mais tarde.'
}));

app.use(express.json({ limit: '32kb' }));
app.use(express.text({ type: ['text/csv', 'text/plain'], limit: '2mb' }));
app.use(express.raw({
  type: [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'application/octet-stream'
  ],
  limit: '5mb'
}));

app.get('/health', async (req, res) => {
  try {
    await Health.ping();
    res.status(200).json({ status: 'ok', banco: 'ok' });
  } catch (err) {
    logger.error(err, req);
    res.status(503).json({ status: 'degraded', banco: 'erro' });
  }
});

app.use('/auth', require('./routes/auth'));
app.use('/categorias', protegerRota, require('./routes/categorias'));
app.use('/fontes-destinos', protegerRota, require('./routes/fontesDestinos'));
app.use('/lancamentos', protegerRota, require('./routes/lancamentos'));
app.use('/relatorios', protegerRota, require('./routes/relatorios'));
app.use('/saude-financeira', protegerRota, require('./routes/saudeFinanceira'));

app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

app.use((err, req, res, next) => {
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ erro: 'Token ausente, inválido ou expirado.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ erro: 'Corpo da requisição excede o limite permitido.' });
  }
  logger.error(err, req);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

module.exports = app;
