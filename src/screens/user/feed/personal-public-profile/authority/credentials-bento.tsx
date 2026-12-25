import React from "react";
import { View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Text } from "../../../../../components/ui/text";
import { FormacaoItem, hexToRgba } from "../use-personal-public-profile";
import { styles } from "./styles";

interface BentoPilar {
  key: string;
  label: string;
  valor: string;
  icon: string;
}

interface CredentialsBentoProps {
  personal: any;
  accent: string;
  dnaAtendimento: { label: string; valor: string; icon: string }[];
  modalidadesAtendidas?: string[];
  turnosFormatados?: string[];
  formacoes: FormacaoItem[];
  locaisAtendimento: string[];
}

function getIconePilar(label: string, fallbackIcon?: string): any {
  const l = label.toLowerCase();
  if (l.includes("comunica") || l.includes("suporte")) return "chatbubbles-outline";
  if (l.includes("cobran") || l.includes("ritmo")) return "flame-outline";
  if (l.includes("contato") || l.includes("feedback") || l.includes("acompanh")) return "calendar-outline";
  if (l.includes("formato") || l.includes("modalidade")) return "layers-outline";
  if (l.includes("turno") || l.includes("horário")) return "time-outline";
  return fallbackIcon || "pulse-outline";
}

function getRotuloPilar(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("comunica")) return "Canal e Estilo";
  if (l.includes("cobran")) return "Ritmo e Cobrança";
  if (l.includes("contato")) return "Frequência de Feedback";
  return label;
}

function SectionHeading({ title, accent, subtitle }: { title: string; accent: string; subtitle: string }) {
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

export function CredentialsBento({
  personal,
  accent,
  dnaAtendimento,
  modalidadesAtendidas = [],
  turnosFormatados = [],
  formacoes,
  locaisAtendimento,
}: CredentialsBentoProps) {
  const accentSoft = hexToRgba(accent, 0.16);
  const accentBorder = hexToRgba(accent, 0.45);

  const bentoPilares: BentoPilar[] = dnaAtendimento.map((dna) => ({
    key: dna.label,
    label: getRotuloPilar(dna.label),
    valor: dna.valor,
    icon: getIconePilar(dna.label, dna.icon),
  }));

  if (bentoPilares.length > 0 && bentoPilares.length % 2 !== 0) {
    if (modalidadesAtendidas.length > 0) {
      bentoPilares.push({
        key: "formato-atendimento",
        label: "Formato do Plano",
        valor: modalidadesAtendidas.join(" + "),
        icon: "layers-outline",
      });
    } else if (turnosFormatados.length > 0) {
      bentoPilares.push({
        key: "turnos-atendimento",
        label: "Turnos Disponíveis",
        valor: turnosFormatados.join(" • "),
        icon: "time-outline",
      });
    }
  }

  const temCredenciais = Boolean(personal?.cref) || formacoes.length > 0;
  const crefVerificado = Boolean(personal?.cref_verificado);

  return (
    <>
      {bentoPilares.length > 0 ? (
        <View style={styles.sectionBlock}>
          <SectionHeading
            title="Estilo de Acompanhamento"
            accent={accent}
            subtitle="Como o treinador conduz sua rotina e feedbacks"
          />
          <View style={styles.bentoGrid}>
            {bentoPilares.map((pilar, idx) => {
              const isLastOdd = idx === bentoPilares.length - 1 && bentoPilares.length % 2 !== 0;
              return (
                <View key={pilar.key} style={[styles.bentoCard, isLastOdd && styles.bentoCardFull]}>
                  <View style={styles.bentoCardTop}>
                    <View style={[styles.bentoIconBox, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                      <Ionicons name={pilar.icon as any} size={17} color={accent} />
                    </View>
                  </View>
                  <Text style={styles.bentoLabel} numberOfLines={1}>
                    {pilar.label}
                  </Text>
                  <Text style={styles.bentoValue} numberOfLines={2}>
                    {pilar.valor}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {temCredenciais ? (
        <View style={styles.sectionBlock}>
          <SectionHeading
            title="Formação e Certificações"
            accent={accent}
            subtitle="Registro profissional e qualificação acadêmica"
          />

          <View style={styles.credentialsCard}>
            {personal?.cref ? (
              <View style={[styles.crefHighlightCard, crefVerificado && styles.crefHighlightVerified]}>
                <View style={[styles.crefIconCircle, crefVerificado && styles.crefIconCircleVerified]}>
                  <MaterialCommunityIcons
                    name={crefVerificado ? "check-decagram" : "card-account-details-outline"}
                    size={20}
                    color={crefVerificado ? "#22C55E" : "#A1A1AA"}
                  />
                </View>
                <View style={styles.crefInfoCol}>
                  <View style={styles.crefTopRow}>
                    <Text style={styles.crefLabel}>Registro Profissional</Text>
                    {crefVerificado ? (
                      <View style={styles.verifiedBadge}>
                        <Ionicons name="shield-checkmark" size={11} color="#22C55E" />
                        <Text style={styles.verifiedBadgeText}>Verificado</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.crefNumber} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                    CREF {personal.cref}
                  </Text>
                </View>
              </View>
            ) : null}

            {formacoes.length > 0 ? (
              <View style={personal?.cref ? styles.academicSectionSpaced : undefined}>
                <View style={styles.academicHeaderRow}>
                  <Ionicons name="school" size={15} color={accent} />
                  <Text style={styles.academicHeaderTitle}>Formação Acadêmica & Especializações</Text>
                </View>

                <View style={styles.academicList}>
                  {formacoes.map((f, idx) => (
                    <View
                      key={f.id || `${f.titulo}-${idx}`}
                      style={[styles.academicCard, { borderLeftColor: accent }]}
                    >
                      <View style={[styles.academicIconBox, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                        <Ionicons name="school-outline" size={18} color={accent} />
                      </View>
                      <View style={styles.academicTextCol}>
                        <Text style={styles.formacaoTitle}>{f.titulo}</Text>
                        <Text style={styles.formacaoInst}>{f.instituicao}</Text>
                      </View>
                      {f.ano ? (
                        <View style={[styles.anoPill, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                          <Text style={[styles.anoPillText, { color: accent }]}>{f.ano}</Text>
                        </View>
                      ) : (
                        <View style={styles.certBadgeMini}>
                          <Ionicons name="ribbon" size={13} color="#22C55E" />
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      {locaisAtendimento.length > 0 ? (
        <View style={[styles.sectionBlock, { marginBottom: 0 }]}>
          <SectionHeading
            title="Locais de Atendimento"
            accent={accent}
            subtitle="Onde o treinador realiza atendimentos presenciais"
          />
          <View style={styles.locaisWrap}>
            {locaisAtendimento.map((loc, idx) => (
              <View key={`${loc}-${idx}`} style={styles.localChip}>
                <Ionicons name="business-outline" size={14} color={accent} />
                <Text style={styles.localChipText}>{loc}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </>
  );
}
