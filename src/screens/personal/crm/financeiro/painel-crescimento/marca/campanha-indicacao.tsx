import React, { useState } from "react";
import { Image, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { FeedbackModal } from "../../../../../../components/ui/feedback-modal";
import { Text } from "../../../../../../components/ui/text";
import { AlunoQuente, DadosCarteira, primeiroNome } from "../dados-carteira";
import {
  abrirWhatsAppComTexto,
  ContatoPersonal,
  montarMensagemAluno,
  montarMensagemAmigo,
  OFERTAS_INDICACAO,
  OfertaId,
} from "../indicacao";
import type { PerfilMarcaData } from "../use-painel-crescimento";
import { styles } from "./styles";

interface CampanhaIndicacaoProps {
  carteira: DadosCarteira | null;
  alunosQuentes: AlunoQuente[];
  perfil?: PerfilMarcaData;
}

type Camada = "aluno" | "amigo";

function estiloSinal(sinal: string): { isDestaqueVerde: boolean; isEstrela: boolean } {
  const s = sinal.toLowerCase();
  const isEstrela = s.includes("5") || s.includes("estrela") || s.includes("★") || s.includes("avali");
  const isDestaqueVerde =
    !isEstrela && (s.includes("frequ") || s.includes("treino") || s.includes("ciclo") || s.includes("dia"));
  return { isDestaqueVerde, isEstrela };
}

export function CampanhaIndicacao({ carteira, alunosQuentes, perfil }: CampanhaIndicacaoProps) {
  const [alunoId, setAlunoId] = useState<string | null>(null);
  const [ofertaId, setOfertaId] = useState<OfertaId>("desconto");
  const [opcoes, setOpcoes] = useState<Record<OfertaId, string>>({
    desconto: "10",
    bonus: "avaliacao",
    vip: "experimental",
  });
  const [copiada, setCopiada] = useState<Camada | null>(null);
  const [erroVisivel, setErroVisivel] = useState(false);

  const aluno = alunosQuentes.find((item) => item.conexao_id === alunoId) || alunosQuentes[0] || null;
  const oferta = OFERTAS_INDICACAO.find((item) => item.id === ofertaId) || OFERTAS_INDICACAO[0];

  if (!aluno) {
    return (
      <View style={styles.cardPadrao}>
        <View style={styles.emptyInlineBox}>
          <View style={styles.emptyInlineIconBox}>
            <Ionicons name="flame-outline" size={20} color="#FF6B00" />
          </View>
          <Text style={styles.emptyInlineText}>
            {carteira
              ? "Nenhum aluno com sinal forte de indicação ainda. Ele aparece aqui quando avalia você com 5 estrelas, faz 8 treinos em 30 dias ou completa 60 dias de parceria treinando."
              : "Não foi possível carregar seus alunos agora. Puxe a tela para baixo para tentar de novo."}
          </Text>
        </View>
      </View>
    );
  }

  const nomeCurto = primeiroNome(aluno.nome);
  const contato: ContatoPersonal = {
    nome: perfil?.nome || "Personal Trainer",
    telefone: carteira?.telefonePersonal || null,
    instagram: perfil?.instagram || null,
  };
  const camadas: {
    id: Camada;
    passo: string;
    titulo: string;
    subtitulo: string;
    texto: string;
    enviar: string;
    destaqueVerde: boolean;
  }[] = [
    {
      id: "aluno",
      passo: "PASSO 1",
      titulo: `1. Envie para ${nomeCurto}`,
      subtitulo: "Convite direto no WhatsApp do seu aluno",
      texto: montarMensagemAluno(aluno, oferta.id, opcoes[oferta.id], contato),
      enviar: "WhatsApp",
      destaqueVerde: false,
    },
    {
      id: "amigo",
      passo: "PASSO 2",
      titulo: `2. Bloco para ${nomeCurto} encaminhar ao amigo`,
      subtitulo: "Envie logo abaixo para o aluno repassar em 1 toque",
      texto: montarMensagemAmigo(aluno, oferta.id, opcoes[oferta.id], contato),
      enviar: "Enviar bloco",
      destaqueVerde: true,
    },
  ];

  const copiar = async (camada: Camada, texto: string) => {
    await Clipboard.setStringAsync(texto);
    setCopiada(camada);
    setTimeout(() => setCopiada((atual) => (atual === camada ? null : atual)), 2500);
  };

  const enviar = async (texto: string) => {
    try {
      await abrirWhatsAppComTexto(texto, aluno.telefone);
    } catch {
      setErroVisivel(true);
    }
  };

  return (
    <View style={styles.cardPadrao}>
      <View style={styles.campanhaHeaderRow}>
        <Text style={styles.campanhaRotulo}>ALUNOS QUENTES</Text>
        <View style={styles.campanhaCountPill}>
          <Text style={styles.campanhaCountText}>
            {alunosQuentes.length} {alunosQuentes.length === 1 ? "pronto" : "prontos"}
          </Text>
        </View>
      </View>

      {alunosQuentes.map((item) => {
        const ativo = item.conexao_id === aluno.conexao_id;
        return (
          <TouchableOpacity
            key={item.conexao_id}
            style={[styles.quenteRow, ativo && styles.quenteRowAtivo]}
            onPress={() => setAlunoId(item.conexao_id)}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ selected: ativo }}
          >
            <View style={[styles.quenteAvatar, ativo && styles.quenteAvatarAtivo]}>
              {item.foto_url ? (
                <Image source={{ uri: item.foto_url }} style={styles.quenteAvatarImg} />
              ) : (
                <Text style={styles.quenteAvatarInicial}>{item.nome.charAt(0).toUpperCase()}</Text>
              )}
            </View>
            <View style={styles.quenteTextos}>
              <Text style={styles.quenteNome} numberOfLines={1}>
                {item.nome}
              </Text>
              <View style={styles.sinaisWrap}>
                {item.sinais.map((sinal, idx) => {
                  const visual = estiloSinal(sinal);
                  return (
                    <View
                      key={`${sinal}-${idx}`}
                      style={[
                        styles.sinalPill,
                        visual.isEstrela && styles.sinalPillOrange,
                        visual.isDestaqueVerde && styles.sinalPillGreen,
                      ]}
                    >
                      <Ionicons
                        name={visual.isEstrela ? "star" : visual.isDestaqueVerde ? "flame" : "checkmark-circle"}
                        size={10}
                        color={visual.isEstrela ? "#FF6B00" : visual.isDestaqueVerde ? "#22C55E" : "#D4D4DC"}
                      />
                      <Text
                        style={[
                          styles.sinalPillText,
                          visual.isEstrela && { color: "#FF8533" },
                          visual.isDestaqueVerde && { color: "#4ADE80" },
                        ]}
                        numberOfLines={1}
                      >
                        {sinal}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
            <Ionicons
              name={ativo ? "checkmark-circle" : "ellipse-outline"}
              size={20}
              color={ativo ? "#FF6B00" : "#52525B"}
              style={{ flexShrink: 0 }}
            />
          </TouchableOpacity>
        );
      })}

      <View style={[styles.campanhaHeaderRow, styles.campanhaRotuloEspaco]}>
        <Text style={styles.campanhaRotulo}>ESCOLHA A OFERTA EM 1 TOQUE</Text>
      </View>

      {OFERTAS_INDICACAO.map((item) => {
        const ativa = item.id === oferta.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.ofertaCard, ativa && styles.ofertaCardAtiva]}
            onPress={() => setOfertaId(item.id)}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ selected: ativa }}
          >
            <View style={[styles.ofertaIconBox, ativa && styles.ofertaIconBoxAtivo]}>
              <Ionicons name={item.icone} size={18} color={ativa ? "#FF6B00" : "#A1A1AA"} />
            </View>
            <View style={styles.quenteTextos}>
              <Text style={[styles.ofertaTitulo, ativa && { color: "#FFFFFF" }]}>{item.titulo}</Text>
              <Text style={styles.ofertaResumo} numberOfLines={2}>
                {item.resumo}
              </Text>
            </View>
            <Ionicons
              name={ativa ? "checkmark-circle" : "ellipse-outline"}
              size={20}
              color={ativa ? "#FF6B00" : "#52525B"}
              style={{ flexShrink: 0 }}
            />
          </TouchableOpacity>
        );
      })}

      <View style={styles.opcoesRow}>
        {oferta.opcoes.map((opcao) => {
          const ativa = opcoes[oferta.id] === opcao.id;
          return (
            <TouchableOpacity
              key={opcao.id}
              style={[styles.opcaoChip, ativa && styles.opcaoChipAtivo]}
              onPress={() => setOpcoes((atual) => ({ ...atual, [oferta.id]: opcao.id }))}
              activeOpacity={0.8}
            >
              <Text
                style={[styles.opcaoChipTexto, ativa && styles.opcaoChipTextoAtivo]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {opcao.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.campanhaHeaderRow, styles.campanhaRotuloEspaco]}>
        <Text style={styles.campanhaRotulo}>KIT DE MENSAGEM EM 2 CAMADAS</Text>
      </View>

      {camadas.map((camada, indice) => (
        <View
          key={camada.id}
          style={[
            styles.kitLayerCard,
            camada.destaqueVerde ? styles.kitLayerCardGreen : styles.kitLayerCardOrange,
            indice === camadas.length - 1 && { marginBottom: 0 },
          ]}
        >
          <View style={styles.kitLayerTopRow}>
            <View style={[styles.kitStepBadge, camada.destaqueVerde && styles.kitStepBadgeGreen]}>
              <Text style={[styles.kitStepBadgeText, camada.destaqueVerde && { color: "#22C55E" }]}>
                {camada.passo}
              </Text>
            </View>
            <Text style={styles.kitLayerTitle} numberOfLines={2}>
              {camada.titulo}
            </Text>
          </View>
          <Text style={styles.kitLayerSub}>{camada.subtitulo}</Text>

          <View style={[styles.kitMessageBox, camada.destaqueVerde && { borderLeftColor: "#22C55E" }]}>
            <Text style={styles.mensagemTexto}>{camada.texto}</Text>
          </View>

          <View style={styles.indicacaoActionsRow}>
            <TouchableOpacity
              style={styles.btnIndicacaoSec}
              onPress={() => copiar(camada.id, camada.texto)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={copiada === camada.id ? "checkmark-circle" : "copy-outline"}
                size={15}
                color={copiada === camada.id ? "#22C55E" : "#FFFFFF"}
              />
              <Text
                style={[styles.btnIndicacaoSecText, copiada === camada.id && { color: "#22C55E" }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                {copiada === camada.id ? "Copiado!" : "Copiar"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnIndicacaoPri, camada.destaqueVerde && styles.btnIndicacaoGreen]}
              onPress={() => enviar(camada.texto)}
              activeOpacity={0.85}
            >
              <Ionicons
                name="logo-whatsapp"
                size={15}
                color={camada.destaqueVerde ? "#22C55E" : "#FF6B00"}
              />
              <Text
                style={[styles.btnIndicacaoPriText, camada.destaqueVerde && { color: "#22C55E" }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.76}
              >
                {camada.enviar}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <FeedbackModal
        visible={erroVisivel}
        variant="warning"
        title="WhatsApp Indisponível"
        message="Não foi possível abrir o WhatsApp. Toque em Copiar e cole a mensagem na conversa."
        onConfirm={() => setErroVisivel(false)}
      />
    </View>
  );
}
