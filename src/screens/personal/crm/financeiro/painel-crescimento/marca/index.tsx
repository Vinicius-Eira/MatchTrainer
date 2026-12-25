import React, { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../../../../../components/ui/text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { FeedbackModal } from "../../../../../../components/ui/feedback-modal";
import { usePlanAccent } from "../../../../../../theme/plan-accent";
import type { AlunoQuente, DadosCarteira } from "../dados-carteira";
import { BusinessKPIs } from "../use-painel-crescimento";
import { CampanhaIndicacao } from "./campanha-indicacao";
import { styles } from "./styles";

interface AbaMarcaVitrineProps {
  kpis: BusinessKPIs | null;
  carteira: DadosCarteira | null;
  alunosQuentes: AlunoQuente[];
  onAcaoChecklist: (chave: string) => void;
  onAbrirEstudio: () => void;
  navigation: any;
}

function navegarComSeguranca(
  navigation: any,
  rota: string,
  fallbackMensagem: string,
  onAviso: (msg: string) => void
) {
  try {
    let nav = navigation;
    while (nav) {
      const state = nav.getState?.();
      if (state?.routeNames?.includes(rota)) {
        nav.navigate(rota);
        return;
      }
      nav = nav.getParent?.();
    }
    onAviso(fallbackMensagem);
  } catch {
    onAviso(fallbackMensagem);
  }
}

export function Marca({
  kpis,
  carteira,
  alunosQuentes,
  onAcaoChecklist,
  onAbrirEstudio,
  navigation,
}: AbaMarcaVitrineProps) {
  const accent = usePlanAccent();
  const [modalFeedback, setModalFeedback] = useState<{
    visible: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
  }>({ visible: false, title: "", message: "" });
  const fecharFeedback = () => setModalFeedback((prev) => ({ ...prev, visible: false, onConfirm: undefined }));

  const marca = kpis?.marca;
  const scoreMarca = Number(marca?.score_marca || 0);
  const notaMedia = Number(marca?.nota_media || 0);
  const totalAvaliacoes = Number(marca?.total_avaliacoes || 0);
  const checklist = Array.isArray(marca?.checklist) ? marca.checklist : [];
  const depoimentos = Array.isArray(marca?.depoimentos) ? marca.depoimentos : [];
  const crefVerificado = Boolean(marca?.perfil?.cref_verificado);

  const corMarca = scoreMarca >= 80 ? "#00E676" : "#FF6B00";
  const statusMarca =
    scoreMarca >= 80
      ? "Vitrine de Alta Conversão"
      : scoreMarca >= 50
        ? "Vitrine em Construção"
        : "Perfil Subaproveitado";

  const handleAbrirAvaliacoes = () => {
    navegarComSeguranca(
      navigation,
      "Avaliacoes",
      "Acesse suas avaliações pelo menu principal do seu perfil.",
      (msg) => setModalFeedback({ visible: true, title: "Avaliações", message: msg, confirmText: "Entendi" })
    );
  };

  const handleToqueSeloCref = () => {
    if (crefVerificado) {
      setModalFeedback({
        visible: true,
        title: "CREF Verificado",
        message: "Seu registro profissional já está validado e visível no seu perfil público.",
        confirmText: "Entendi",
      });
      return;
    }

    setModalFeedback({
      visible: true,
      title: "Como ativar o Selo CREF?",
      message: marca?.perfil?.cref
        ? `Seu CREF (${marca.perfil.cref}) foi informado. Envie a cédula profissional em Minha Vitrine para ativar o selo "CREF verificado".`
        : "Cadastre o número do seu CREF no seu perfil profissional para solicitar a verificação e ganhar o selo oficial.",
      confirmText: "Abrir Perfil",
      cancelText: "Fechar",
      onConfirm: () => {
        fecharFeedback();
        navegarComSeguranca(
          navigation,
          "PersonalSetup",
          "Abra a aba Perfil no menu inferior para editar seu CREF.",
          (msg) => setModalFeedback({ visible: true, title: "Perfil", message: msg, confirmText: "Entendi" })
        );
      },
    });
  };

  return (
    <View>
      <View style={styles.mrrCard}>
        <LinearGradient colors={["rgba(255, 107, 0, 0.14)", "transparent"]} style={StyleSheet.absoluteFill} />
        <View style={styles.scoreMainRow}>
          <View style={[styles.scoreCircle, { borderColor: corMarca, shadowColor: corMarca }]}>
            <Text style={styles.scoreNumber}>{scoreMarca}</Text>
          </View>
          <View style={styles.scoreTextContainer}>
            <Text style={styles.scoreLabel}>FORÇA DA SUA MARCA</Text>
            <Text style={[styles.scoreStatusTitle, { color: corMarca }]}>{statusMarca}</Text>
            <Text style={styles.scoreDesc}>
              Quanto mais forte sua vitrine no MatchTrainer, maior a confiança dos alunos antes mesmo da primeira mensagem.
            </Text>
          </View>
        </View>

        <View style={styles.marcaStatsRow}>
          <TouchableOpacity
            style={styles.marcaStatBox}
            onPress={handleAbrirAvaliacoes}
            activeOpacity={0.75}
          >
            <View style={styles.marcaStatIconBox}>
              <Ionicons name="ribbon-outline" size={18} color="#FF6B00" />
            </View>
            <Text
              numberOfLines={1}
              style={[styles.marcaStatVal, totalAvaliacoes <= 0 && styles.marcaStatValEmpty]}
            >
              {totalAvaliacoes > 0 ? notaMedia.toFixed(1) : "—"}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              style={[styles.marcaStatLabel, totalAvaliacoes <= 0 && styles.marcaStatLabelEmpty]}
            >
              {totalAvaliacoes > 0 ? "Nota" : "Não possui nota"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.marcaStatBox} onPress={handleToqueSeloCref} activeOpacity={0.75}>
            <View style={styles.marcaStatIconBox}>
              <MaterialCommunityIcons
                name={crefVerificado ? "shield-check" : "shield-alert-outline"}
                size={18}
                color={crefVerificado ? "#00E676" : "#FF6B00"}
              />
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.marcaStatVal}>
              {crefVerificado ? "Ativo" : "Validar"}
            </Text>
            <Text style={styles.marcaStatLabel} numberOfLines={1}>
              Selo CREF
            </Text>
          </TouchableOpacity>

          <View style={styles.marcaStatBox}>
            <View style={styles.marcaStatIconBox}>
              <Ionicons name="people" size={18} color="#FF6B00" />
            </View>
            <Text style={styles.marcaStatVal} numberOfLines={1}>
              {kpis?.alunos_ativos || 0}
            </Text>
            <Text style={styles.marcaStatLabel} numberOfLines={1}>
              Base Ativa
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionTitleRow}>
        <Ionicons name="albums-outline" size={18} color={accent.primary} />
        <Text style={styles.sectionTitle}>Estúdio de Autoridade</Text>
      </View>
      <TouchableOpacity
        style={[styles.estudioBannerCard, { borderColor: accent.border }]}
        onPress={onAbrirEstudio}
        activeOpacity={0.85}
      >
        <LinearGradient
          colors={[accent.soft, "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.estudioBannerTop}>
          <View style={[styles.estudioIconBox, { backgroundColor: accent.soft, borderColor: accent.primary }]}>
            <Ionicons name="images-outline" size={24} color={accent.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.estudioTag, { color: accent.isElite ? accent.primaryStrong : accent.primary }]}>
              STORIES & WHATSAPP
            </Text>
            <Text style={styles.estudioTitle}>Gerar Cards da Sua Marca</Text>
            <Text style={styles.estudioDesc}>
              Depoimento verificado, marco de resultado e agenda de vagas, preenchidos com os seus dados reais e prontos para postar.
            </Text>
          </View>
        </View>
        <View style={[styles.estudioBtn, { backgroundColor: accent.soft, borderColor: accent.primary }]}>
          <Text
            style={[styles.estudioBtnText, { color: accent.primary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            Abrir Estúdio de Cards
          </Text>
          <Ionicons name="arrow-forward" size={16} color={accent.primary} />
        </View>
      </TouchableOpacity>

      <View style={styles.sectionTitleRow}>
        <Ionicons name="checkmark-done-outline" size={18} color="#FF6B00" />
        <Text style={styles.sectionTitle}>Checklist de Autoridade</Text>
      </View>
      <View style={styles.cardPadrao}>
        {checklist.map((item, idx) => (
          <TouchableOpacity
            key={item.chave || idx}
            style={[styles.checkRow, idx === checklist.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 }]}
            onPress={() => !item.concluido && onAcaoChecklist(item.chave)}
            disabled={item.concluido}
            activeOpacity={0.75}
          >
            <Ionicons
              name={item.concluido ? "checkmark-circle" : "ellipse-outline"}
              size={20}
              color={item.concluido ? "#00E676" : "#FF6B00"}
            />
            <Text style={[styles.checkLabel, item.concluido && { color: "#888", textDecorationLine: "line-through" }]}>
              {item.label}
            </Text>
            {item.concluido ? (
              <Text style={styles.checkPtsDone}>+{item.pontos} pts</Text>
            ) : (
              <View style={styles.checkFixBadge}>
                <Text style={styles.checkFixText}>Corrigir ›</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sectionTitleRow}>
        <Ionicons name="megaphone-outline" size={18} color="#FF6B00" />
        <Text style={styles.sectionTitle}>Campanha de Indicação</Text>
      </View>
      <CampanhaIndicacao carteira={carteira} alunosQuentes={alunosQuentes} perfil={marca?.perfil} />

      <View style={styles.sectionTitleRow}>
        <Ionicons name="star-outline" size={18} color="#FF6B00" />
        <Text style={styles.sectionTitle}>Depoimentos em Destaque</Text>
        <TouchableOpacity style={styles.sectionActionLink} onPress={handleAbrirAvaliacoes}>
          <Text style={styles.sectionActionLinkText}>Ver todos</Text>
          <Ionicons name="chevron-forward" size={14} color="#FF6B00" />
        </TouchableOpacity>
      </View>
      <View style={styles.cardPadrao}>
        {depoimentos.length === 0 ? (
          <View style={styles.emptyInlineBox}>
            <Ionicons name="chatbubble-ellipses-outline" size={22} color="#888" />
            <Text style={styles.emptyInlineText}>
              Assim que seus alunos avaliarem seu trabalho (4 ou 5 estrelas), os melhores depoimentos aparecerão aqui prontos para virar card de Stories.
            </Text>
          </View>
        ) : (
          depoimentos.slice(0, 3).map((dep, idx) => {
            const qtdEstrelas = Math.max(0, Math.min(5, Math.round(Number(dep?.nota) || 0)));
            return (
              <View
                key={dep.id || idx}
                style={[styles.depCard, idx === Math.min(depoimentos.length, 3) - 1 && { marginBottom: 0 }]}
              >
                <View style={styles.depHeader}>
                  <Text style={styles.depAutor} numberOfLines={1}>
                    {dep.aluno_nome || "Aluno"}
                  </Text>
                  <View style={styles.depHeaderRight}>
                    <View style={styles.depVerifiedPill}>
                      <Ionicons name="checkmark-circle" size={11} color="#22C55E" />
                      <Text style={styles.depVerifiedText}>Verificada</Text>
                    </View>
                    <View style={{ flexDirection: "row", gap: 2 }}>
                      {Array.from({ length: qtdEstrelas }).map((_, i) => (
                        <Ionicons key={i} name="star" size={12} color="#FF6B00" />
                      ))}
                    </View>
                  </View>
                </View>
                <Text style={styles.depTexto} numberOfLines={3}>
                  {dep.comentario}
                </Text>
              </View>
            );
          })
        )}
      </View>

      <FeedbackModal
        visible={modalFeedback.visible}
        variant="info"
        title={modalFeedback.title}
        message={modalFeedback.message}
        confirmText={modalFeedback.confirmText || "Entendi"}
        cancelText={modalFeedback.cancelText}
        onConfirm={modalFeedback.onConfirm || fecharFeedback}
        onCancel={modalFeedback.cancelText ? fecharFeedback : undefined}
      />
    </View>
  );
}