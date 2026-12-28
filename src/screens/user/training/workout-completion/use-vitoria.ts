import { useCallback, useEffect, useMemo, useState } from "react";
import { mostrarToast } from "../../../../components/ui/toast";
import { ROTULO_GRUPO, ZONA_DO_GRUPO, type ZonaCorpo } from "../../../../domain/training-engine/grupos-musculares";
import { resumirHabito, type ResumoHabito } from "../../../../domain/training-engine/habito";
import { supabase } from "../../../../services/supabase";
import { listarExecucoesDoAluno, resolverEscopoAluno } from "../../../../services/treino/aluno-treinos-service";
import type { ResumoVitoria } from "../../../../services/treino/finalizar-treino";
import { tatil } from "../../../../utils/haptics";

export const ESFORCOS = [
  { rotulo: "Leve", valor: 4 },
  { rotulo: "Moderado", valor: 7 },
  { rotulo: "Intenso", valor: 8 },
  { rotulo: "Máximo", valor: 10 },
];

export function formatarDuracao(segundos: number): string {
  const total = Math.max(0, Math.round(segundos));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const resto = total % 60;
  if (horas > 0) return `${horas}h${String(minutos).padStart(2, "0")}`;
  return `${minutos}:${String(resto).padStart(2, "0")}`;
}

export function formatarKgInteiro(kg: number): string {
  return Math.round(kg).toLocaleString("pt-BR");
}

export function formatarKgPr(kg: number): string {
  const arredondado = Math.round(kg * 10) / 10;
  return arredondado.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

export function variacaoVolume(atual: number, anterior: number | null): number | null {
  if (!anterior || anterior <= 0 || atual <= 0) return null;
  return Math.round(((atual - anterior) / anterior) * 100);
}

export function zonasDoResumo(resumo: Pick<ResumoVitoria, "grupos">): Partial<Record<ZonaCorpo, number>> {
  const series: Partial<Record<ZonaCorpo, number>> = {};
  resumo.grupos.forEach((grupo) => {
    const zona = ZONA_DO_GRUPO[grupo.grupo];
    series[zona] = (series[zona] || 0) + grupo.series;
  });
  const maior = Math.max(1, ...Object.values(series).map((valor) => valor || 0));
  const zonas: Partial<Record<ZonaCorpo, number>> = {};
  (Object.keys(series) as ZonaCorpo[]).forEach((zona) => {
    zonas[zona] = (series[zona] || 0) / maior;
  });
  return zonas;
}

export function rotulosDosGrupos(resumo: Pick<ResumoVitoria, "grupos">, limite = 4): string[] {
  return resumo.grupos.slice(0, limite).map((grupo) => ROTULO_GRUPO[grupo.grupo]);
}

export function useVitoria(resumo: ResumoVitoria | null) {
  const [habito, setHabito] = useState<ResumoHabito | null>(null);
  const [esforco, setEsforco] = useState<number | null>(null);
  const [recado, setRecado] = useState("");
  const [recadoEnviado, setRecadoEnviado] = useState(false);
  const [enviandoRecado, setEnviandoRecado] = useState(false);

  useEffect(() => {
    if (!resumo) return;
    let ativo = true;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const [execucoes, perfil] = await Promise.all([
        listarExecucoesDoAluno(resolverEscopoAluno(user.id, resumo.conexaoId), {
          select: "id, treino_id, treino_nome, data_inicio, criado_em, tempo_total_segundos, volume_total_kg",
          limit: 80,
        }),
        supabase.from("usuarios").select("frequencia_treino").eq("id", user.id).maybeSingle(),
      ]);
      return resumirHabito(execucoes.data || [], perfil.data?.frequencia_treino);
    })()
      .then((resultado) => {
        if (ativo && resultado) setHabito(resultado);
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [resumo]);

  const registrarEsforco = useCallback(
    async (valor: number) => {
      if (!resumo) return;
      const anterior = esforco;
      tatil.selecao();
      setEsforco(valor);
      const { error } = await supabase.from("treinos_execucoes").update({ esforco_rpe: valor }).eq("id", resumo.execucaoId);
      if (error) {
        setEsforco(anterior);
        mostrarToast({ message: "Não deu para salvar agora. Tente de novo.", tone: "aviso" });
      }
    },
    [esforco, resumo]
  );

  const enviarRecado = useCallback(async () => {
    const texto = recado.trim();
    if (!resumo || !texto || enviandoRecado) return;
    setEnviandoRecado(true);
    const { error } = await supabase
      .from("treinos_execucoes")
      .update({ observacao_geral: texto.slice(0, 500) })
      .eq("id", resumo.execucaoId);
    setEnviandoRecado(false);
    if (error) {
      mostrarToast({ message: "Não deu para enviar agora. Tente de novo.", tone: "aviso" });
      return;
    }
    tatil.sucesso();
    setRecadoEnviado(true);
  }, [enviandoRecado, recado, resumo]);

  const zonas = useMemo(() => (resumo ? zonasDoResumo(resumo) : {}), [resumo]);

  return {
    habito,
    esforco,
    registrarEsforco,
    recado,
    setRecado,
    recadoEnviado,
    enviandoRecado,
    enviarRecado,
    zonas,
  };
}
