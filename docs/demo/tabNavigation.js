function proximoIndiceAba(abas, indiceAtual, tecla) {
  const habilitadas = abas
    .map((aba, indice) => ({ aba, indice }))
    .filter(({ aba }) => !aba.disabled);
  if (habilitadas.length === 0) return -1;

  const posicaoAtual = habilitadas.findIndex(({ indice }) => indice === indiceAtual);
  if (tecla === 'Home') return habilitadas[0].indice;
  if (tecla === 'End') return habilitadas[habilitadas.length - 1].indice;
  if (posicaoAtual === -1) return -1;

  if (tecla === 'ArrowRight') return habilitadas[(posicaoAtual + 1) % habilitadas.length].indice;
  if (tecla === 'ArrowLeft') {
    return habilitadas[(posicaoAtual - 1 + habilitadas.length) % habilitadas.length].indice;
  }
  return -1;
}

if (typeof window !== 'undefined') window.proximoIndiceAba = proximoIndiceAba;
if (typeof module !== 'undefined') module.exports = { proximoIndiceAba };
