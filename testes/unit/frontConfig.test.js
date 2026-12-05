const test = require('node:test');
const assert = require('node:assert/strict');
const { resolverApiBase, PROD_API_BASE } = require('../../docs/demo/config');

test('resolvedor usa a API local para hosts de desenvolvimento', () => {
  for (const [host, port, protocol] of [
    ['localhost', '4200', 'http:'],
    ['127.0.0.1', '8080', 'http:'],
    ['api.localhost', '4200', 'http:'],
    ['192.168.1.20', '8080', 'http:'],
    ['172.31.0.2', '8080', 'http:'],
    ['host.docker.internal', '8080', 'http:']
  ]) {
    assert.equal(resolverApiBase(host, port, protocol), 'http://localhost:3000');
  }
});

test('resolvedor usa a URL HTTPS configurada para hosts públicos', () => {
  assert.equal(resolverApiBase('portfolio.example', '', 'https:'), PROD_API_BASE);
  assert.match(PROD_API_BASE, /^https:\/\//);
});

test('resolvedor mantém fallback local para abertura por arquivo', () => {
  assert.equal(resolverApiBase('', '', 'file:'), 'http://localhost:3000');
});
