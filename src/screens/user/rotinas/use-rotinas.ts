import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gruposDaLista, type GrupoCanonico } from "../../../domain/training-engine/grupos-musculares";
import { estadoDeRecuperacao, melhorRotinaParaHoje } from "../../../domain/training-engine/recuperacao";
import { minutosEstimados } from "../../../domain/training-engine/versao-curta";
import { supabase } from "../../../services/supabase";
import { listarExecucoesDoAluno, resolverEscopoAluno } from "../../../services/treino/aluno-treinos-service";
import { carregarProgramaAutonomo, type ProgramaAutonomo, type Rotina } from "../../../services/treino/rotinas-service";

export interface RotinaComResumo extends Rotina {
  grupos: GrupoCanonico[];
  ultimaVezIso: string | null;
  duracaoMediaMin: number | null;
  minutosEstimados: number;
}

export interface ExecucaoRecente {
  id: string;
  treinoId: string | null;
  nome: string;
  dataIso: string;
  duracaoMin: number | null;
  volumeKg: number | null;
}

export function tempoRelativo(iso: string | null, agora = Date.now()): string {
  if (!iso) return "Nunca feita";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "Nunca feita";
  const inicioHoje = new Date(agora);
  inicioHoje.setHours(0, 0, 0, 0);
  const inicioDia = new Date(data);
  inicioDia.setHours(0, 0, 0, 0);
  const dias = Math.round((inicioHoje.getTime() - inicioDia.getTime()) / 86_400_000);
  if (dias <= 0) return "Hoje";
  if (dias === 1) return "Ontem";
  if (dias < 7) return `Há ${dias} dias`;
  const semanas = Math.floor(dias / 7);
  if (semanas < 5) return semanas === 1 ? "Há 1 semana" : `Há ${semanas} semanas`;
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
}

function duracaoValida(segundos: unknown): number | null {
  const valor = Number(segundos);
  if (!Number.isFinite(valor) || valor < 600 || valor > 4 * 3600) return null;
  return valor;
}

export function useRotinas(navigation: any) {
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [programa, setPrograma] = useState<ProgramaAutonomo | null>(null);
  const [execucoes, setExecucoes] = useState<any[]>([]);
  const ativoRef = useRef(true);

  const buscar = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
    const [prog, execs] = await Promise.all([
      carregarProgramaAutonomo(user.id),
      listarExecucoesDoAluno(resolverEscopoAluno(user.id, null), {
        select: "id, treino_id, treino_nome, data_inicio, data_fim, criado_em, tempo_total_segundos, volume_total_kg, dados_execucao",
        limit: 40,
      }),
    ]);
    return { userId: user.id, programa: prog, execucoes: execs.data || [] };
  }, []);

  const aplicar = useCallback((resultado: { userId: string; programa: ProgramaAutonomo | null; execucoes: any[] }) => {
    if (!ativoRef.current) return;
    setUserId(resultado.userId);
    setPrograma(resultado.programa);
    setExecucoes(resultado.execucoes);
    setErro(null);
  }, []);

  const falhar = useCallback((err: any) => {
    if (!ativoRef.current) return;
    setErro(err?.message || "Não foi possível carregar suas rotinas.");
  }, []);

  useEffect(() => {
    ativoRef.current = true;
    buscar()
      .then(aplicar)
      .catch(falhar)
      .finally(() => ativoRef.current && setCarregando(false));
    const remover = navigation.addListener("focus", () => {
      buscar().then(aplicar).catch(falhar);
    });
    return () => {
      ativoRef.current = false;
      remover();
    };
  }, [aplicar, buscar, falhar, navigation]);

  const atualizar = useCallback(() => {
    setAtualizando(true);
    buscar()
      .then(aplicar)
      .catch(falhar)
      .finally(() => ativoRef.current && setAtualizando(false));
  }, [aplicar, buscar, falhar]);

  const estados = useMemo(() => estadoDeRecuperacao(execucoes), [execucoes]);

  const rotinas: RotinaComResumo[] = useMemo(() => {
    const lista = programa?.rotinas || [];
    return lista.map((rotina) => {
      const feitas = execucoes.filter((exec) => exec?.treino_id && String(exec.treino_id) === rotina.id);
      const duracoes = feitas
        .slice(0, 5)
        .map((exec) => duracaoValida(exec.tempo_total_segundos))
        .filter((valor): valor is number => valor !== null);
      return {
        ...rotina,
        grupos: gruposDaLista(rotina.exercicios.map((ex) => ({ grupo: ex.grupo, nome: ex.nome }))),
        ultimaVezIso: feitas[0]?.data_inicio || feitas[0]?.criado_em || null,
        duracaoMediaMin:
          duracoes.length > 0 ? Math.round(duracoes.reduce((acc, valor) => acc + valor, 0) / duracoes.length / 60) : null,
        minutosEstimados: minutosEstimados(
          rotina.exercicios.map((ex) => ({ id: ex.chave, nome: ex.nome, series: ex.series, descansoSeg: ex.descansoSeg }))
        ),
      };
    });
  }, [execucoes, programa]);

  const proximaDoRodizio = useMemo(() => {
    if (rotinas.length === 0) return null;
    const ultima = execucoes.find((exec) => exec?.treino_id && rotinas.some((r) => r.id === String(exec.treino_id)));
    if (!ultima) return rotinas[0].id;
    const indice = rotinas.findIndex((r) => r.id === String(ultima.treino_id));
    return rotinas[(indice + 1) % rotinas.length].id;
  }, [execucoes, rotinas]);

  const sugerida = useMemo(
    () => melhorRotinaParaHoje(rotinas, estados, proximaDoRodizio)?.id ?? proximaDoRodizio,
    [estados, proximaDoRodizio, rotinas]
  );

  const recentes: ExecucaoRecente[] = useMemo(
    () =>
      execucoes.slice(0, 5).map((exec) => {
        const duracao = duracaoValida(exec.tempo_total_segundos);
        const volume = Number(exec.volume_total_kg);
        return {
          id: String(exec.id),
          treinoId: exec.treino_id ? String(exec.treino_id) : null,
          nome: exec.treino_nome || "Treino",
          dataIso: exec.data_inicio || exec.criado_em,
          duracaoMin: duracao ? Math.round(duracao / 60) : null,
          volumeKg: Number.isFinite(volume) && volume > 0 ? Math.round(volume) : null,
        };
      }),
    [execucoes]
  );

  return { carregando, atualizando, erro, userId, rotinas, estados, sugerida, recentes, atualizar };
}
