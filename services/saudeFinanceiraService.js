const SAUDE_AVISO = 'Informações educativas; não constituem recomendação financeira profissional.';

function criarSaudeFinanceiraService(dependencias = {}) {
  const obterSaude = () => dependencias.Saude || require('../models/Saude');
  const obterRelatorio = () => dependencias.Relatorio || require('../models/Relatorio');
  const obterDatas = () => dependencias.datas || require('../utils/datas');
  const obterCalculos = () => dependencias.calculos || require('../utils/saude');

  return {
    async consultar(usuarioId) {
      const Saude = obterSaude();
      const Relatorio = obterRelatorio();
      const datas = obterDatas();
      const calculos = obterCalculos();
      const hoje = datas.hojeUTC();
      const mesAtual = hoje.slice(0, 7);
      const inicioMesAtual = `${mesAtual}-01`;

      const [medias, saldoReserva, parcelasPorMes, gastosPorClassificacao, categoriaVsMedia, faturas3meses, saldoContas, gastosPorCategoria] = await Promise.all([
        Saude.medias(usuarioId),
        Saude.saldoReserva(usuarioId),
        Saude.parcelasPorMes(usuarioId, 12),
        Saude.gastosPorClassificacao(usuarioId, inicioMesAtual, hoje),
        Saude.categoriaVsMedia(usuarioId),
        Relatorio.faturas(usuarioId, 3),
        Saude.saldoContas(usuarioId),
        Saude.gastosPorCategoriaMes(usuarioId, inicioMesAtual, hoje)
      ]);

      const mediaEntradasMensal = medias.entradas / 3;
      const mediaSaidasMensal = medias.saidas / 3;
      const totalFaturas3meses = faturas3meses.cartoes.reduce((total, cartao) =>
        total + cartao.faturas.reduce((soma, fatura) => soma + Number(fatura.total || 0), 0), 0);

      const tp = calculos.taxaPoupanca(medias.entradas, medias.saidas);
      const cc = calculos.comprometimentoCartoes(totalFaturas3meses, mediaEntradasMensal);
      const mr = calculos.mesesDeReserva(saldoReserva, mediaSaidasMensal);
      const dist = calculos.distribuicao503020(gastosPorClassificacao, mediaEntradasMensal);
      const parcelasFuturas = calculos.listarParcelasFuturas(parcelasPorMes);
      const projecao = calculos.projetarSaldo(mediaEntradasMensal, mediaSaidasMensal, parcelasPorMes, 6);
      const totalParcelasFuturas = parcelasFuturas.reduce((soma, parcela) => soma + parcela.total, 0);
      const categoriasForaDaCurva = categoriaVsMedia
        .filter(categoria => categoria.mediaAnterior > 0 && categoria.ratio > 1.30)
        .map(categoria => ({
          nome: categoria.nome,
          total: categoria.totalAtual,
          mediaAnterior: categoria.mediaAnterior,
          ratio: categoria.ratio
        }));

      const ie = calculos.indiceEndividamento(totalParcelasFuturas, mediaEntradasMensal);
      const rm = calculos.runwayMeses(saldoContas, mediaSaidasMensal);
      const sc = calculos.scoreSaude({ taxaPoupanca: tp, comprometimentoCartoes: cc, mesesDeReserva: mr });
      const cg = calculos.concentracaoGastos(gastosPorCategoria.categorias, gastosPorCategoria.totalGastos);
      const tg = calculos.tendenciaGastos(mesAtual, gastosPorCategoria.totalGastos, mediaSaidasMensal);

      const indicadores = {
        taxaPoupanca: tp,
        comprometimentoCartoes: cc,
        parcelasFuturas,
        distribuicao503020: dist,
        mesesDeReserva: mr,
        categoriasForaDaCurva,
        indiceEndividamento: ie,
        runwayMeses: rm,
        scoreSaude: sc,
        concentracaoGastos: cg,
        tendenciaGastos: tg
      };

      const dicas = calculos.gerarDicas({
        taxaPoupanca: tp,
        comprometimentoCartoes: cc,
        mesesDeReserva: mr,
        projecao,
        categoriasForaDaCurva,
        indiceEndividamento: ie,
        runwayMeses: rm,
        concentracaoGastos: cg,
        tendenciaGastos: tg
      });

      return { aviso: SAUDE_AVISO, indicadores, projecao, dicas };
    }
  };
}

const servico = criarSaudeFinanceiraService();
servico.criarSaudeFinanceiraService = criarSaudeFinanceiraService;
servico.SAUDE_AVISO = SAUDE_AVISO;

module.exports = servico;
