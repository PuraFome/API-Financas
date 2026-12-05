const test = require('node:test');
const assert = require('node:assert/strict');
const { criarSaudeFinanceiraService, SAUDE_AVISO } = require('../../services/saudeFinanceiraService');
const calculos = require('../../utils/saude');

test('consultar compõe indicadores, projeção e dicas sem misturar contas', async () => {
  const periodos = [];
  let chamadasHoje = 0;
  const Saude = {
    medias: async id => { assert.equal(id, 42); return { entradas: 9000, saidas: 6000 }; },
    saldoReserva: async id => { assert.equal(id, 42); return 12000; },
    parcelasPorMes: async (id, meses) => {
      assert.equal(id, 42);
      assert.equal(meses, 12);
      return { '2027-01': 100, '2027-02': 200 };
    },
    gastosPorClassificacao: async (id, inicio, fim) => {
      periodos.push([id, inicio, fim]);
      return { necessidade: 1500, desejo: 600, poupanca: 200, naoClassificado: 100 };
    },
    categoriaVsMedia: async () => [
      { nome: 'Moradia', totalAtual: 800, mediaAnterior: 400, ratio: 2 },
      { nome: 'Mercado', totalAtual: 400, mediaAnterior: 300, ratio: 1.3 },
      { nome: 'Saúde', totalAtual: 100, mediaAnterior: 0, ratio: 3 }
    ],
    saldoContas: async () => 5000,
    gastosPorCategoriaMes: async (id, inicio, fim) => {
      periodos.push([id, inicio, fim]);
      return {
        categorias: [{ nome: 'Moradia', total: 80 }, { nome: 'Mercado', total: 40 }],
        totalGastos: 120
      };
    }
  };
  const Relatorio = {
    faturas: async (id, meses) => {
      assert.equal(id, 42);
      assert.equal(meses, 3);
      return { cartoes: [{ faturas: [{ total: '20.00' }, { total: 30 }] }] };
    }
  };
  const service = criarSaudeFinanceiraService({
    Saude,
    Relatorio,
    datas: { hojeUTC: () => { chamadasHoje += 1; return '2026-12-05'; } },
    calculos
  });

  const resultado = await service.consultar(42);
  assert.equal(chamadasHoje, 1);
  assert.deepEqual(periodos, [[42, '2026-12-01', '2026-12-05'], [42, '2026-12-01', '2026-12-05']]);
  assert.equal(resultado.aviso, SAUDE_AVISO);
  assert.deepEqual(Object.keys(resultado.indicadores), [
    'taxaPoupanca', 'comprometimentoCartoes', 'parcelasFuturas', 'distribuicao503020',
    'mesesDeReserva', 'categoriasForaDaCurva', 'indiceEndividamento', 'runwayMeses',
    'scoreSaude', 'concentracaoGastos', 'tendenciaGastos'
  ]);
  assert.deepEqual(resultado.indicadores.categoriasForaDaCurva, [
    { nome: 'Moradia', total: 800, mediaAnterior: 400, ratio: 2 }
  ]);
  assert.equal(resultado.indicadores.comprometimentoCartoes, 0.0167);
  assert.equal(resultado.projecao.length, 6);
  assert.ok(Array.isArray(resultado.dicas));
});
