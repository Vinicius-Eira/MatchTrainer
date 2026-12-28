import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../../components/ui/botao";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import { mostrarToast } from "../../../../components/ui/toast";
import { cancelarLembretesDaSessao } from "../../../../services/notificacoes/lembretes-locais";
import {
  contarSeries,
  nomeDoExercicioAtual,
  sessaoEstaParada,
  useSessaoAtiva,
  type RascunhoSessao,
} from "../../../../services/treino/sessao-ativa";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { tatil } from "../../../../utils/haptics";

function horaCurta(ms: number): string {
  const data = new Date(ms);
  return `${String(data.getHours()).padStart(2, "0")}:${String(data.getMinutes()).padStart(2, "0")}`;
}

interface AutonomoResgateCardProps {
  rascunho: RascunhoSessao;
  onAbrir: (parametros: Record<string, unknown>) => void;
}

export function AutonomoResgateCard({ rascunho, onAbrir }: AutonomoResgateCardProps) {
  const accent = usePlanAccent();
  const { feitas, total } = contarSeries(rascunho);
  const parada = sessaoEstaParada(rascunho);
  const atual = nomeDoExercicioAtual(rascunho);
  const base = { treinoId: rascunho.treinoId, conexaoId: rascunho.conexaoId, retomar: true };

  const descartar = async () => {
    const copia = rascunho;
    tatil.aviso();
    await cancelarLembretesDaSessao();
    await useSessaoAtiva.getState().descartar();
    mostrarToast({
      message: "Treino em aberto descartado",
      tone: "neutral",
      inTab: true,
      actionLabel: "Desfazer",
      onAction: () => useSessaoAtiva.getState().iniciar(copia),
    });
  };

  const titulo = parada ? "Seu treino ficou aberto" : "Treino em andamento";
  const detalhe = parada
    ? rascunho.ultimaSerieEm
      ? `Última série às ${horaCurta(rascunho.ultimaSerieEm)}. Fechamos nesse horário para não contar o tempo parado.`
      : "Nenhuma série foi marcada nesta sessão."
    : `Começou às ${horaCurta(rascunho.iniciadoEm)} · ${feitas}/${total} séries${atual ? ` · ${atual}` : ""}`;

  return (
    <SurfaceCard accent={parada ? "aviso" : "primary"} level={2}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm, marginBottom: 6 }}>
        <Ionicons
          name={parada ? "alert-circle-outline" : "pulse"}
          size={18}
          color={parada ? tokens.semantic.aviso.color : accent.primary}
        />
        <Text variant="kicker" tone={parada ? "aviso" : "accent"} numberOfLines={1} style={{ flex: 1 }}>
          {titulo}
        </Text>
      </View>
      <Text variant="title" tone="primary" numberOfLines={1}>
        {rascunho.treinoNome}
      </Text>
      <Text variant="caption" tone="secondary" style={{ marginTop: 2 }} numberOfLines={3}>
        {detalhe}
      </Text>

      <View style={{ flexDirection: "row", gap: tokens.spacing.sm, marginTop: tokens.spacing.md }}>
        {parada && rascunho.ultimaSerieEm ? (
          <>
            <Botao
              title={`Fechar às ${horaCurta(rascunho.ultimaSerieEm)}`}
              variant="solid"
              style={{ flex: 1 }}
              onPress={() => onAbrir({ ...base, acao: "finalizar", fecharEm: rascunho.ultimaSerieEm })}
            />
            <Botao title="Continuar" variant="secondary" style={{ flex: 1 }} onPress={() => onAbrir(base)} />
          </>
        ) : parada ? (
          <>
            <Botao title="Continuar" variant="secondary" style={{ flex: 1 }} onPress={() => onAbrir(base)} />
            <Botao title="Descartar" variant="destrutivo" style={{ flex: 1 }} onPress={descartar} />
          </>
        ) : (
          <>
            <Botao title="Continuar" variant="solid" style={{ flex: 1 }} onPress={() => onAbrir(base)} />
            <Botao
              title="Finalizar"
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => onAbrir({ ...base, acao: "finalizar" })}
            />
          </>
        )}
      </View>
    </SurfaceCard>
  );
}
