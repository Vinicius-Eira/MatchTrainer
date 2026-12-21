import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Text } from "../../../../../components/ui/text";
import {
  FormacaoItem,
  getEspecialidadeInfo,
  hexToRgba,
  VitrineConfig,
} from "../use-personal-public-profile";
import { CredentialsBento } from "./credentials-bento";
import { styles } from "./styles";

interface AuthorityProps {
  personal: any;
  corDestaque?: string;
  vitrineConfig: VitrineConfig;
  formacoes: FormacaoItem[];
  todasAsTags: string[];
  locaisAtendimento: string[];
  dnaAtendimento: { label: string; valor: string; icon: string }[];
  diferenciaisLegacy?: string;
  modalidadesAtendidas?: string[];
  turnosFormatados?: string[];
}

function getIconeDiferencial(texto: string): any {
  const t = texto.toLowerCase();
  if (t.includes("vídeo") || t.includes("video") || t.includes("execução")) return "videocam-outline";
  if (t.includes("whatsapp") || t.includes("suporte") || t.includes("chat") || t.includes("contato")) return "chatbubbles-outline";
  if (t.includes("carga") || t.includes("ajuste") || t.includes("semanal") || t.includes("evolução")) return "trending-up-outline";
  if (t.includes("rotina") || t.includes("horário") || t.includes("tempo") || t.includes("adapt")) return "time-outline";
  if (t.includes("avalia") || t.includes("meta") || t.includes("bioimped") || t.includes("resultado")) return "analytics-outline";
  if (t.includes("lesão") || t.includes("dor") || t.includes("segur") || t.includes("saúde")) return "shield-checkmark-outline";
  if (t.includes("dieta") || t.includes("nutri") || t.includes("aliment")) return "nutrition-outline";
  if (t.includes("app") || t.includes("planilha") || t.includes("treino")) return "barbell-outline";
  return "ribbon-outline";
}

function getIconeEspecialidade(tag: string): any {
  const t = tag.toLowerCase();
  if (t.includes("hipertrofia")) return "barbell-outline";
  if (t.includes("emagrecimento")) return "flame-outline";
  if (t.includes("saude") || t.includes("saúde") || t.includes("qualidade")) return "heart-outline";
  if (t.includes("performance") || t.includes("rendimento")) return "speedometer-outline";
  if (t.includes("gestante") || t.includes("gravidez")) return "body-outline";
  if (t.includes("idoso") || t.includes("longevidade")) return "walk-outline";
  if (t.includes("lesão") || t.includes("lesao") || t.includes("dor") || t.includes("reabilitação")) return "medkit-outline";
  if (
    t.includes("médica") ||
    t.includes("medica") ||
    t.includes("clínica") ||
    t.includes("clinica") ||
    t.includes("cardio") ||
    t.includes("hiperten") ||
    t.includes("diabet")
  ) {
    return "pulse-outline";
  }
  if (
    t.includes("postura") ||
    t.includes("coluna") ||
    t.includes("joelho") ||
    t.includes("ombro") ||
    t.includes("quadril") ||
    t.includes("tornozelo")
  ) {
    return "shield-checkmark-outline";
  }
  return "fitness-outline";
}

function SectionTitle({ title, accent, subtitle }: { title: string; accent: string; subtitle: string }) {
  return (
    <View style={styles.sectionHeaderWrap}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionBar, { backgroundColor: accent }]} />
        <Text style={styles.sectionTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
          {title}
        </Text>
      </View>
      <Text style={styles.sectionSubtitle}>{subtitle}</Text>
    </View>
  );
}

export function Authority({
  personal,
  corDestaque = "#FF6B00",
  vitrineConfig,
  formacoes,
  todasAsTags,
  locaisAtendimento,
  dnaAtendimento,
  diferenciaisLegacy,
  modalidadesAtendidas,
  turnosFormatados,
}: AuthorityProps) {
  const accent = corDestaque || "#FF6B00";
  const accentSoft = hexToRgba(accent, 0.16);
  const accentBorder = hexToRgba(accent, 0.48);
  const accentCardBorder = hexToRgba(accent, 0.42);

  const metodoTitulo = vitrineConfig?.metodo_titulo?.trim() || "";
  const metodoDescricao = vitrineConfig?.metodo_descricao?.trim() || "";

  const diferenciaisLista: string[] =
    Array.isArray(vitrineConfig?.diferenciais_lista) && vitrineConfig.diferenciais_lista.length > 0
      ? vitrineConfig.diferenciais_lista
      : diferenciaisLegacy && diferenciaisLegacy.trim() && diferenciaisLegacy.trim() !== metodoDescricao
        ? diferenciaisLegacy
            .split(/\n|;|•/)
            .map((s) => s.trim())
            .filter((s) => s.length > 2)
        : [];

  const temMetodo = Boolean(metodoTitulo || metodoDescricao);

  return (
    <View style={styles.container}>
      <View style={styles.sectionBlock}>
        <SectionTitle
          title="Sobre o Treinador"
          accent={accent}
          subtitle="Conheça a trajetória e o foco deste profissional"
        />
        <View style={[styles.bioCard, { borderLeftColor: accent }]}>
          <Text style={styles.bodyText}>
            {personal?.descricao?.trim() ||
              "Profissional dedicado a construir treinos inteligentes, seguros e adaptados à rotina real de cada aluno."}
          </Text>
        </View>
      </View>

      {todasAsTags.length > 0 ? (
        <View style={styles.sectionBlock}>
          <SectionTitle
            title="Especialidades"
            accent={accent}
            subtitle="Áreas de domínio técnico e objetivos atendidos"
          />
          <View style={styles.modularCard}>
            <View style={styles.chipsWrap}>
              {todasAsTags.map((tag, idx) => {
                const info = getEspecialidadeInfo(tag);
                const destaque = idx < 3;
                return (
                  <View
                    key={`${tag}-${idx}`}
                    style={[
                      styles.specChip,
                      destaque && {
                        backgroundColor: accentSoft,
                        borderColor: accentBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name={getIconeEspecialidade(tag)}
                      size={15}
                      color={destaque ? accent : "#D4D4DC"}
                    />
                    <Text
                      style={[styles.specChipText, destaque && styles.specChipTextHighlight]}
                      numberOfLines={1}
                    >
                      {info.title}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}

      {temMetodo ? (
        <View style={styles.sectionBlock}>
          <SectionTitle
            title="Metodologia"
            accent={accent}
            subtitle="Como o treino e a evolução são estruturados na prática"
          />
          <View style={[styles.metodoCard, { borderColor: accentCardBorder }]}>
            <LinearGradient
              colors={[hexToRgba(accent, 0.16), "transparent"]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.metodoTopGlow}
            />

            <View style={styles.metodoTopRow}>
              <View style={[styles.metodoPill, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                <Ionicons name="layers-outline" size={12} color={accent} />
                <Text style={[styles.metodoPillText, { color: accent }]}>Método de Trabalho</Text>
              </View>
            </View>

            {metodoTitulo ? <Text style={styles.metodoTitle}>{metodoTitulo}</Text> : null}

            {metodoTitulo && metodoDescricao ? <View style={styles.metodoDivider} /> : null}

            {metodoDescricao ? <Text style={styles.metodoDesc}>{metodoDescricao}</Text> : null}
          </View>
        </View>
      ) : null}

      {diferenciaisLista.length > 0 ? (
        <View style={styles.sectionBlock}>
          <SectionTitle
            title="Diferenciais"
            accent={accent}
            subtitle="O que está incluso na experiência com este treinador"
          />
          <View style={styles.difList}>
            {diferenciaisLista.map((item, idx) => {
              const destaque = idx < 2;
              return (
                <View
                  key={`${item}-${idx}`}
                  style={[
                    styles.difItemCard,
                    destaque && {
                      borderColor: hexToRgba(accent, 0.36),
                      borderLeftWidth: 3,
                      borderLeftColor: accent,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.difItemIconBox,
                      destaque
                        ? { backgroundColor: accentSoft, borderColor: accentBorder }
                        : styles.difItemIconBoxNeutral,
                    ]}
                  >
                    <Ionicons
                      name={getIconeDiferencial(item)}
                      size={17}
                      color={destaque ? accent : "#22C55E"}
                    />
                  </View>
                  <Text style={styles.difItemText}>{item}</Text>
                  <Ionicons name="checkmark-circle" size={18} color="#22C55E" style={{ flexShrink: 0 }} />
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      <CredentialsBento
        personal={personal}
        accent={accent}
        dnaAtendimento={dnaAtendimento}
        modalidadesAtendidas={modalidadesAtendidas}
        turnosFormatados={turnosFormatados}
        formacoes={formacoes}
        locaisAtendimento={locaisAtendimento}
      />
    </View>
  );
}
