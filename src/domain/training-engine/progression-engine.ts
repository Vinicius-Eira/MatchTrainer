import { ResumoExercicioSessao, SugestaoProgressaoCarga } from "./types";
import { calcularE1RM } from "./volume-engine";

function arredondarIncremento(
  valor: number,
  incremento: number,
  modo: "proximo" | "baixo" = "proximo"
): number {
  const inc = incremento > 0 ? incremento : 2;
  const fn = modo === "baixo" ? Math.floor : Math.round;
  return Number((fn(valor / inc) * inc).toFixed(2));
}

export function sugerirProgressaoCarga(params: {
  historicoRecentePrimeiro: ResumoExercicioSessao[];
  repsAlvoDesejadas?: number | null;
  incrementoEquipamentoKg?: number | null;
  esforcoSessaoRpe?: number | null;
}): SugestaoProgressaoCarga {
  const { historicoRecentePrimeiro, repsAlvoDesejadas, incrementoEquipamentoKg, esforcoSessaoRpe } = params;

  if (!historicoRecentePrimeiro || historicoRecentePrimeiro.length === 0) {
    return {
      disponivel: false,
      acao: "sem_historico",
      cargaSugeridaKg: null,
      repsSugeridas: repsAlvoDesejadas || null,
      incrementoAplicadoKg: 0,
      e1rmReferenciaKg: null,
      referenciaIsoVolumeKg: null,
      alertaIsoVolume: null,
      confianca: "baixa",
      tituloCurto: "Sem histórico ainda",
      explicacao: "Registre sua primeira sessão deste exercício para liberar sugestões baseadas no seu desempenho real.",
    };
  }

  const ultima = historicoRecentePrimeiro[0];
  const penultima = historicoRecentePrimeiro[1] || null;
  const incremento = incrementoEquipamentoKg && incrementoEquipamentoKg > 0 ? incrementoEquipamentoKg : ultima.incrementoKg;

  const seriesTrabalho = ultima.seriesValidas;
  if (seriesTrabalho.length === 0 || ultima.maiorCargaKg <= 0) {
    return {
      disponivel: false,
      acao: "sem_historico",
      cargaSugeridaKg: null,
      repsSugeridas: repsAlvoDesejadas || null,
      incrementoAplicadoKg: 0,
      e1rmReferenciaKg: null,
      referenciaIsoVolumeKg: null,
      alertaIsoVolume: null,
      confianca: "baixa",
      tituloCurto: "Informe a carga",
      explicacao: "Registre carga e repetições exatas nas séries para calcular uma referência de progressão.",
    };
  }

  const melhorSerie = [...seriesTrabalho].sort(
    (a, b) => (b.e1rmKg || 0) - (a.e1rmKg || 0) || b.cargaInformadaKg - a.cargaInformadaKg
  )[0];

  const cargaRef = melhorSerie.cargaInformadaKg;
  const repsRef = melhorSerie.reps;
  const e1rmInformado = calcularE1RM(cargaRef, repsRef);
  const rpeRef = ultima.rpeMedio ?? esforcoSessaoRpe ?? null;
  const rirRef = ultima.rirMedio;

  const confianca: "alta" | "media" | "baixa" = ultima.usaFaixaEstimada
    ? "baixa"
    : historicoRecentePrimeiro.length >= 2 && (rirRef !== null || rpeRef !== null)
      ? "alta"
      : "media";

  if (ultima.relatoDor) {
    const cargaProtecao = Math.max(incremento, arredondarIncremento(cargaRef * 0.92, incremento, "baixo"));
    return {
      disponivel: true,
      acao: "reduzir_carga",
      cargaSugeridaKg: cargaProtecao,
      repsSugeridas: repsRef,
      incrementoAplicadoKg: Number((cargaProtecao - cargaRef).toFixed(2)),
      e1rmReferenciaKg: e1rmInformado,
      referenciaIsoVolumeKg: null,
      alertaIsoVolume: null,
      confianca: "alta",
      tituloCurto: `Proteção articular: ${cargaProtecao} kg`,
      explicacao: `Houve relato de dor na última sessão (${cargaRef} kg × ${repsRef}). Sugerimos reduzir de forma conservadora para ${cargaProtecao} kg e priorizar execução confortável.`,
    };
  }

  if (repsAlvoDesejadas && repsAlvoDesejadas > 0 && Math.abs(repsAlvoDesejadas - repsRef) >= 2) {
    const volumeSerieRef = cargaRef * repsRef;
    const referenciaIsoVolumeKg = Number((volumeSerieRef / repsAlvoDesejadas).toFixed(2));

    const cargaEquivalenteE1rm = e1rmInformado
      ? e1rmInformado / (1 + repsAlvoDesejadas / 30)
      : cargaRef;

    const tetoSeguro = repsAlvoDesejadas < repsRef ? cargaRef * 1.1 : cargaRef * 1.05;
    const cargaLimitada = Math.min(cargaEquivalenteE1rm, tetoSeguro);
    const cargaSugeridaKg = Math.max(
      incremento,
      arredondarIncremento(cargaLimitada, incremento, "baixo")
    );

    const diffIsoPct =
      cargaSugeridaKg > 0 ? Math.round(((referenciaIsoVolumeKg - cargaSugeridaKg) / cargaSugeridaKg) * 100) : 0;

    const alertaIsoVolume =
      diffIsoPct >= 8
        ? `Igualar o volume puro daria ${referenciaIsoVolumeKg} kg (+${diffIsoPct}% acima do equivalente fisiológico de esforço). Preferimos uma referência conservadora por e1RM.`
        : null;

    return {
      disponivel: true,
      acao: "ajustar_faixa",
      cargaSugeridaKg,
      repsSugeridas: repsAlvoDesejadas,
      incrementoAplicadoKg: Number((cargaSugeridaKg - cargaRef).toFixed(2)),
      e1rmReferenciaKg: e1rmInformado,
      referenciaIsoVolumeKg,
      alertaIsoVolume,
      confianca,
      tituloCurto: `Referência p/ ${repsAlvoDesejadas} reps: ${cargaSugeridaKg} kg`,
      explicacao: `Na última sessão você fez ${cargaRef} kg × ${repsRef} reps. Para testar ${repsAlvoDesejadas} reps mantendo esforço equivalente, ${cargaSugeridaKg} kg é um ponto de partida seguro e ajustável.`,
    };
  }

  const faixaAlvo = ultima.faixaRepsAlvo || { min: Math.max(6, repsRef - 2), max: repsRef };
  const todasNoTopo = seriesTrabalho.every((s) => s.reps >= faixaAlvo.max);
  const mediaReps = seriesTrabalho.reduce((a, s) => a + s.reps, 0) / seriesTrabalho.length;
  const abaixoDoMinimo = mediaReps < faixaAlvo.min;

  const esforcoNoLimite = (rirRef !== null && rirRef <= 0) || (rpeRef !== null && rpeRef >= 9.5);
  const temMargemEsforco =
    (rirRef !== null && rirRef >= 2) || (rpeRef !== null && rpeRef <= 8) || (rirRef === null && rpeRef === null);

  const consistenciaConfirmada =
    !penultima ||
    penultima.maiorCargaKg >= cargaRef * 0.95;

  if (abaixoDoMinimo) {
    const cargaAlivio = esforcoNoLimite
      ? Math.max(incremento, arredondarIncremento(cargaRef - incremento, incremento, "proximo"))
      : cargaRef;
    return {
      disponivel: true,
      acao: esforcoNoLimite ? "reduzir_carga" : "manter",
      cargaSugeridaKg: cargaAlivio,
      repsSugeridas: faixaAlvo.min,
      incrementoAplicadoKg: Number((cargaAlivio - cargaRef).toFixed(2)),
      e1rmReferenciaKg: e1rmInformado,
      referenciaIsoVolumeKg: Number(((cargaRef * repsRef) / faixaAlvo.min).toFixed(2)),
      alertaIsoVolume: null,
      confianca,
      tituloCurto: esforcoNoLimite ? `Ajustar p/ ${cargaAlivio} kg` : `Manter ${cargaRef} kg`,
      explicacao: `A média ficou em ${mediaReps.toFixed(0)} reps (abaixo da faixa ${faixaAlvo.min}–${faixaAlvo.max}). Mantenha controle técnico antes de subir a carga.`,
    };
  }

  if (todasNoTopo && !esforcoNoLimite && temMargemEsforco && consistenciaConfirmada && !ultima.usaFaixaEstimada) {
    const tetoSubida = cargaRef * 1.075;
    const incrementoAplicado =
      cargaRef + incremento <= tetoSubida ? incremento : Math.max(1, Number((tetoSubida - cargaRef).toFixed(1)));
    const cargaNova = Number((cargaRef + incrementoAplicado).toFixed(1));

    return {
      disponivel: true,
      acao: "aumentar_carga",
      cargaSugeridaKg: cargaNova,
      repsSugeridas: faixaAlvo.min,
      incrementoAplicadoKg: Number((cargaNova - cargaRef).toFixed(2)),
      e1rmReferenciaKg: e1rmInformado,
      referenciaIsoVolumeKg: null,
      alertaIsoVolume: null,
      confianca,
      tituloCurto: `Testar ${cargaNova} kg (+${incrementoAplicado} kg)`,
      explicacao: `Você completou todas as séries no topo da faixa (${faixaAlvo.max} reps) com ${cargaRef} kg. Sugestão conservadora: testar ${cargaNova} kg mirando ${faixaAlvo.min}–${faixaAlvo.max} reps.`,
    };
  }

  const repsProx = Math.min(faixaAlvo.max, repsRef + 1);
  return {
    disponivel: true,
    acao: "aumentar_reps",
    cargaSugeridaKg: cargaRef,
    repsSugeridas: repsProx,
    incrementoAplicadoKg: 0,
    e1rmReferenciaKg: e1rmInformado,
    referenciaIsoVolumeKg: null,
    alertaIsoVolume: null,
    confianca,
    tituloCurto: `Manter ${cargaRef} kg • Mirar ${repsProx} reps`,
    explicacao: ultima.usaFaixaEstimada
      ? `Na última sessão as repetições ficaram como faixa (${faixaAlvo.min}–${faixaAlvo.max}). Mantenha ${cargaRef} kg e registre o número exato de reps feitas para liberar progressão automática.`
      : esforcoNoLimite
        ? `A última sessão com ${cargaRef} kg foi próxima ao limite. Sugerimos consolidar ${cargaRef} kg antes de subir peso.`
        : `Mantenha ${cargaRef} kg e busque ${repsProx} reps com boa execução antes do próximo aumento de carga.`,
  };
}