import React from "react";
import { View } from "react-native";
import { Text } from "../../../../components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../../components/ui/botao";
import type { PlanCode } from "../../../../services/billing/billing-service";
import type { PlanAccent } from "../../../../theme/plan-accent";
import type { PlanoCard } from "../constants";
import { styles } from "../styles";

interface PlanoCardItemProps {
  plano: PlanoCard;
  isAtual: boolean;
  isPersonal: boolean;
  isOnboardingAutonomo: boolean;
  cicloSelecionado: "mensal" | "anual";
  planAccent: PlanAccent;
  onComprar: (code: PlanCode) => void;
  onContinuarGratis: () => void;
}

export function PlanoCardItem({
  plano,
  isAtual,
  isPersonal,
  isOnboardingAutonomo,
  cicloSelecionado,
  planAccent,
  onComprar,
  onContinuarGratis,
}: PlanoCardItemProps) {
  const usarAnual = cicloSelecionado === "anual" && Boolean(plano.anual);
  const precoExibido = usarAnual && plano.anual ? plano.anual.preco : plano.preco;
  const periodoExibido = usarAnual ? "/ano" : plano.periodo;
  const codeCompra: PlanCode = usarAnual && plano.anual ? plano.anual.code : plano.code;
  const isAlunoPro = plano.code === "aluno_pro";
  const isEliteAtual = isAtual && !isOnboardingAutonomo && isPersonal && planAccent.isElite;
  const accent = isEliteAtual ? planAccent.primary : plano.destaque ? "#FF6B00" : "#71717A";

  return (
    <View
      style={[
        styles.planoCard,
        plano.destaque && styles.planoCardDestaque,
        isEliteAtual && {
          backgroundColor: planAccent.soft,
          borderWidth: 1.4,
          borderColor: planAccent.borderStrong,
        },
      ]}
    >
      {plano.badge ? (
        <View style={styles.planoBadgeRow}>
          <View style={styles.planoBadge}>
            <Ionicons name="star" size={11} color="#FF6B00" />
            <Text style={styles.planoBadgeText} numberOfLines={1}>
              {plano.badge}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={styles.planoHeader}>
        <Text
          style={[
            styles.planoNome,
            plano.destaque && styles.planoNomeDestaque,
            isEliteAtual && { color: planAccent.primaryStrong },
          ]}
          numberOfLines={1}
        >
          {plano.nome}
        </Text>
        <View style={styles.planoPrecoWrap}>
          <Text style={styles.planoPreco} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
            {precoExibido}
          </Text>
          {periodoExibido ? (
            <Text style={styles.planoPeriodo} numberOfLines={1}>
              {periodoExibido}
            </Text>
          ) : null}
        </View>
      </View>

      {usarAnual && plano.anual ? (
        <Text style={styles.planoAnualSub}>
          Cobrança única anual • equivale a {plano.anual.mensalEquivalente} • {plano.anual.desconto}
        </Text>
      ) : null}

      {!isPersonal && plano.code === "aluno_free" ? (
        <Text style={styles.alunoFreeSubtitle}>Incluso para todos os alunos:</Text>
      ) : null}

      {!isPersonal && isAlunoPro ? (
        <Text style={styles.alunoProSubtitle}>Tudo do Grátis, mais recursos com IA:</Text>
      ) : null}

      <View style={styles.planoFeatures}>
        {plano.features.map((feat, i) => (
          <View key={i} style={styles.featureRow}>
            <Ionicons name="checkmark-circle" size={16} color={accent} />
            <Text style={styles.featureText}>{feat}</Text>
          </View>
        ))}
      </View>

      {isAtual && !isOnboardingAutonomo ? (
        <View
          style={[
            styles.planoAtualBadge,
            isEliteAtual && { backgroundColor: planAccent.soft, borderColor: planAccent.border },
          ]}
        >
          <Ionicons name="checkmark-done" size={16} color={isEliteAtual ? planAccent.primaryStrong : "#00E676"} />
          <Text style={[styles.planoAtualText, isEliteAtual && { color: planAccent.primaryStrong }]}>
            SEU PLANO ATUAL
          </Text>
        </View>
      ) : isOnboardingAutonomo && plano.preco === "R$ 0" ? (
        <Botao
          title="Começar com Plano Grátis"
          variant="secondary"
          onPress={onContinuarGratis}
        />
      ) : isOnboardingAutonomo && isAlunoPro ? (
        <Botao
          title={usarAnual ? "Assinar Aluno Pro Anual" : "Assinar Aluno Pro"}
          variant="primary"
          onPress={() => onComprar(codeCompra)}
          iconLeft={<Ionicons name="ribbon-outline" size={15} color="#FF6B00" />}
        />
      ) : (
        <Botao
          title={plano.preco === "R$ 0" ? "Selecionar" : "Assinar"}
          variant={plano.destaque ? "primary" : "secondary"}
          onPress={() => onComprar(codeCompra)}
        />
      )}
    </View>
  );
}
