import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Text } from "../../../../../../components/ui/text";
import type { DadosCarteira, DepoimentoReal } from "../dados-carteira";
import { JANELA_FREQUENCIA_DIAS } from "../dados-carteira";
import { normalizarInstagram } from "../indicacao";
import type { BusinessKPIs } from "../use-painel-crescimento";
import { extrairEspecialidades, ModalidadeAvaliacao, nomeNoCard, textoVagas, TipoCard } from "./conteudo-cards";
import { StoryCardExtras } from "./story-card-extras";
import { styles } from "./styles";

interface StoryCardProps {
  tipo: TipoCard;
  kpis: BusinessKPIs | null;
  carteira: DadosCarteira | null;
  depoimento: DepoimentoReal | null;
  ocultarIdentidade: boolean;
  vagas: number;
  comAssinatura: boolean;
  cor: string;
  dica?: string;
  modalidadeAvaliacao?: ModalidadeAvaliacao;
}

const SELOS: Record<TipoCard, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  depoimento: { label: "DEPOIMENTO VERIFICADO", icon: "shield-checkmark" },
  marco: { label: "MARCO DE RESULTADO", icon: "trophy" },
  agenda: { label: "AGENDA ABERTA", icon: "calendar" },
  apresentacao: { label: "CARTÃO DIGITAL", icon: "id-card" },
  dica: { label: "DICA DE TREINO", icon: "bulb" },
  avaliacao: { label: "AVALIAÇÃO FÍSICA", icon: "pulse" },
};

function hexParaRgba(hex: string, alpha: number): string {
  const limpo = (hex || "#FF6B00").replace("#", "");
  if (limpo.length !== 6) return `rgba(255, 107, 0, ${alpha})`;
  const r = parseInt(limpo.slice(0, 2), 16);
  const g = parseInt(limpo.slice(2, 4), 16);
  const b = parseInt(limpo.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function tamanhoDepoimento(texto: string) {
  if (texto.length > 220) return styles.quoteTextLongo;
  if (texto.length > 120) return styles.quoteTextMedio;
  return null;
}

export function StoryCard({
  tipo,
  kpis,
  carteira,
  depoimento,
  ocultarIdentidade,
  vagas,
  comAssinatura,
  cor,
  dica = "",
  modalidadeAvaliacao = "ambos",
}: StoryCardProps) {
  const perfil = kpis?.marca?.perfil;
  const nomePersonal = perfil?.nome || "Personal Trainer";
  const instagram = normalizarInstagram(perfil?.instagram);
  const especialidades = extrairEspecialidades(perfil?.especialidades);
  const totalAvaliacoes = Number(kpis?.marca?.total_avaliacoes || 0);
  const treinosRecentes = carteira?.treinosConcluidosRecentes || 0;
  const alunosTreinando = carteira?.alunosTreinandoRecentes || 0;

  const corSoft = hexParaRgba(cor, 0.16);
  const corBorda = hexParaRgba(cor, 0.48);
  const corGlow = hexParaRgba(cor, 0.22);
  const selo = SELOS[tipo];

  const cref = (
    <View style={[styles.crefRow, perfil?.cref_verificado && styles.crefRowVerified]}>
      {perfil?.cref_verificado ? <MaterialCommunityIcons name="check-decagram" size={15} color="#22C55E" /> : null}
      <Text
        allowFontScaling={false}
        style={[styles.crefText, perfil?.cref_verificado && { color: "#E4E4E7" }]}
        numberOfLines={1}
      >
        {perfil?.cref ? `CREF ${perfil.cref}` : "Personal Trainer"}
        {perfil?.cidade ? ` • ${perfil.cidade}` : ""}
      </Text>
    </View>
  );

  const fotoPersonal = (
    <View style={styles.avatarWrap}>
      <View style={[styles.avatarHalo, { backgroundColor: corGlow }]} />
      <View style={[styles.avatarRing, { borderColor: cor }]}>
        {perfil?.foto_url ? (
          <Image source={{ uri: perfil.foto_url }} style={styles.avatarImg} />
        ) : (
          <Text allowFontScaling={false} style={[styles.avatarInitial, { color: cor }]}>
            {nomePersonal.charAt(0).toUpperCase()}
          </Text>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.storyCard}>
      <LinearGradient
        colors={[hexParaRgba(cor, 0.16), "#0A0A0E", "#07070B"]}
        locations={[0, 0.42, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.storyTopAccentLine, { backgroundColor: cor }]} />
      <View style={[styles.storyGlowTop, { backgroundColor: cor }]} />
      <View style={[styles.storyGlowBottom, { backgroundColor: cor }]} />

      <View style={styles.storyTopRow}>
        <View style={[styles.storyTopBadge, { backgroundColor: corSoft, borderColor: corBorda }]}>
          <Ionicons name={selo.icon} size={13} color={cor} />
          <Text allowFontScaling={false} style={[styles.storyTopBadgeText, { color: cor }]} numberOfLines={1}>
            {selo.label}
          </Text>
        </View>

        {tipo === "depoimento" ? (
          <View style={styles.verifiedPillStory}>
            <Ionicons name="checkmark-circle" size={12} color="#22C55E" />
            <Text allowFontScaling={false} style={styles.verifiedPillStoryText}>
              Verificada
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.storyMainContent}>
        {tipo === "depoimento" && depoimento ? (
          <View style={styles.depBlock}>
            <View style={[styles.quoteBox, { borderColor: corBorda, borderLeftColor: cor }]}>
              <Text allowFontScaling={false} style={[styles.quoteMark, { color: cor }]}>
                “
              </Text>
              {!ocultarIdentidade && depoimento.aluno_foto ? (
                <Image source={{ uri: depoimento.aluno_foto }} style={[styles.quoteAvatar, { borderColor: cor }]} />
              ) : null}
              <View style={styles.starsRow}>
                {Array.from({ length: Math.min(5, Math.max(1, depoimento.nota)) }).map((_, i) => (
                  <Ionicons key={i} name="star" size={18} color={cor} />
                ))}
              </View>
              <Text
                allowFontScaling={false}
                style={[styles.quoteText, tamanhoDepoimento(depoimento.comentario)]}
                numberOfLines={10}
              >
                {depoimento.comentario}
              </Text>
              <View style={styles.quoteAuthorRow}>
                <View style={[styles.quoteAuthorLine, { backgroundColor: cor }]} />
                <Text allowFontScaling={false} style={[styles.quoteAuthor, { color: cor }]} numberOfLines={1}>
                  {nomeNoCard(depoimento, ocultarIdentidade).toUpperCase()}
                </Text>
                <View style={[styles.quoteAuthorLine, { backgroundColor: cor }]} />
              </View>
            </View>

            <View style={styles.trainerTagBox}>
              <Text allowFontScaling={false} style={styles.treinadoPor} numberOfLines={1}>
                Acompanhamento com <Text allowFontScaling={false} style={styles.treinadoPorNome}>{nomePersonal}</Text>
              </Text>
              {cref}
            </View>
          </View>
        ) : null}

        {tipo === "marco" ? (
          <View style={styles.cardCentro}>
            {fotoPersonal}
            <Text allowFontScaling={false} style={styles.nomePersonal} numberOfLines={2}>
              {nomePersonal}
            </Text>
            {cref}

            <View style={[styles.marcoHeroBox, { backgroundColor: hexParaRgba(cor, 0.1), borderColor: corBorda }]}>
              <Text
                allowFontScaling={false}
                style={[styles.marcoDestaque, { color: cor }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
              >
                {(carteira?.treinosConcluidosTotal || 0).toLocaleString("pt-BR")}
              </Text>
              <Text allowFontScaling={false} style={styles.marcoHeroLabel}>
                {carteira?.treinosConcluidosTotal === 1 ? "TREINO CONCLUÍDO" : "TREINOS CONCLUÍDOS"}
              </Text>
            </View>

            <View style={styles.marcoGrid}>
              {treinosRecentes > 0 ? (
                <View style={styles.marcoBox}>
                  <Text allowFontScaling={false} style={styles.marcoVal}>
                    {treinosRecentes}
                  </Text>
                  <Text allowFontScaling={false} style={styles.marcoLabel} numberOfLines={1}>
                    Em {JANELA_FREQUENCIA_DIAS} dias
                  </Text>
                </View>
              ) : null}
              {alunosTreinando > 0 ? (
                <View style={styles.marcoBox}>
                  <Text allowFontScaling={false} style={styles.marcoVal}>
                    {alunosTreinando}
                  </Text>
                  <Text allowFontScaling={false} style={styles.marcoLabel} numberOfLines={1}>
                    {alunosTreinando === 1 ? "Aluno ativo" : "Alunos ativos"}
                  </Text>
                </View>
              ) : null}
              {totalAvaliacoes > 0 ? (
                <View style={styles.marcoBox}>
                  <Text allowFontScaling={false} style={[styles.marcoVal, { color: "#22C55E" }]}>
                    {Number(kpis?.marca?.nota_media || 0).toFixed(1)}★
                  </Text>
                  <Text allowFontScaling={false} style={styles.marcoLabel} numberOfLines={1}>
                    Nota média
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        {tipo === "agenda" ? (
          <View style={styles.cardCentro}>
            {fotoPersonal}
            <Text allowFontScaling={false} style={styles.nomePersonal} numberOfLines={2}>
              {nomePersonal}
            </Text>
            {cref}

            <View style={[styles.vagasHeroBox, { backgroundColor: corSoft, borderColor: cor }]}>
              <View style={[styles.vagasDot, { backgroundColor: cor }]} />
              <Text
                allowFontScaling={false}
                style={[styles.vagasTexto, { color: "#FFFFFF" }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.62}
              >
                {textoVagas(vagas).toUpperCase()}
              </Text>
            </View>

            {especialidades.length > 0 ? (
              <View style={styles.pillsCenter}>
                {especialidades.map((especialidade) => (
                  <View key={especialidade} style={[styles.specPill, { borderColor: corBorda }]}>
                    <Text allowFontScaling={false} style={styles.specPillText} numberOfLines={1}>
                      {especialidade}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <Text allowFontScaling={false} style={styles.agendaCtaHint} numberOfLines={2}>
              Chame no direct para garantir sua vaga no próximo ciclo
            </Text>
          </View>
        ) : null}

        <StoryCardExtras
          tipo={tipo}
          nomePersonal={nomePersonal}
          especialidades={especialidades}
          cor={cor}
          corSoft={corSoft}
          corBorda={corBorda}
          fotoPersonal={fotoPersonal}
          fotoUrl={perfil?.foto_url || null}
          cref={cref}
          crefTexto={perfil?.cref ? `CREF ${perfil.cref}` : "Personal Trainer"}
          cidade={perfil?.cidade || null}
          crefVerificado={Boolean(perfil?.cref_verificado)}
          dica={dica}
          modalidadeAvaliacao={modalidadeAvaliacao}
          tempoExperiencia={perfil?.tempo_experiencia || null}
          notaMedia={Number(kpis?.marca?.nota_media || 0)}
          totalAvaliacoes={totalAvaliacoes}
        />
      </View>

      <View style={styles.storyFooter}>
        <View style={styles.footerBrandRow}>
          <View style={[styles.footerAccentDot, { backgroundColor: cor }]} />
          <Text
            allowFontScaling={false}
            style={[styles.footerHandle, !comAssinatura && { color: "#FFFFFF" }]}
            numberOfLines={1}
          >
            {instagram || nomePersonal}
          </Text>
        </View>
        {comAssinatura ? (
          <View style={styles.footerAssinaturaPill}>
            <Text allowFontScaling={false} style={styles.footerAssinatura} numberOfLines={1}>
              Treine comigo no MatchTrainer
            </Text>
          </View>
        ) : (
          <View style={[styles.footerProLine, { backgroundColor: corBorda }]} />
        )}
      </View>
    </View>
  );
}
