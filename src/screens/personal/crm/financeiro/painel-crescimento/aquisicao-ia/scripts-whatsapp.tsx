import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Text, TextInput } from "../../../../../../components/ui/text";
import { moderateScale, scale, verticalScale } from "../../../../../../utils/responsive";
import { primeiroNome } from "../dados-carteira";
import type { DadosCarteira } from "../dados-carteira";
import { abrirWhatsAppComTexto } from "../indicacao";
import type { AlunoRiscoItem } from "../use-painel-crescimento";
import {
  CENARIOS_WHATSAPP,
  CenarioWhatsApp,
  montarScriptWhatsApp,
  TomWhatsApp,
  TONS_WHATSAPP,
} from "./modelos-whatsapp";

interface ScriptsWhatsAppProps {
  nomePersonal: string | null;
  carteira: DadosCarteira | null;
  alunosRisco: AlunoRiscoItem[];
}

interface Destinatario {
  id: string;
  nome: string;
  telefone: string | null;
}

const LIMITE_DESTINATARIOS = 8;

export function ScriptsWhatsApp({ nomePersonal, carteira, alunosRisco }: ScriptsWhatsAppProps) {
  const [cenario, setCenario] = useState<CenarioWhatsApp>("aluno_sumido");
  const [tom, setTom] = useState<TomWhatsApp>("amigavel");
  const [destinoId, setDestinoId] = useState<string | null>(null);
  const [edicao, setEdicao] = useState<{ chave: string; texto: string } | null>(null);
  const [textoCopiado, setTextoCopiado] = useState<string | null>(null);
  const [editorFocado, setEditorFocado] = useState(false);

  const destinatarios = useMemo<Destinatario[]>(() => {
    const alunos = carteira?.alunos || [];
    const telefonePorId = new Map(alunos.map((a) => [a.aluno_id, a.telefone]));
    const base =
      cenario === "aluno_sumido"
        ? alunosRisco.map((r) => ({ id: r.aluno_id, nome: r.nome, telefone: telefonePorId.get(r.aluno_id) || null }))
        : alunos.map((a) => ({ id: a.aluno_id, nome: a.nome, telefone: a.telefone }));
    const vistos = new Set<string>();
    return base
      .filter((d) => d.id && !vistos.has(d.id) && vistos.add(d.id))
      .slice(0, LIMITE_DESTINATARIOS);
  }, [cenario, carteira, alunosRisco]);

  const destino = destinatarios.find((d) => d.id === destinoId) || null;
  const padrao = montarScriptWhatsApp(cenario, tom, destino ? primeiroNome(destino.nome) : null, nomePersonal);
  const chave = `${cenario}|${tom}|${destino?.id || ""}`;
  const texto = edicao?.chave === chave ? edicao.texto : padrao;
  const editado = texto !== padrao;
  const copiado = textoCopiado === texto;
  const textoVazio = !texto.trim();
  const setTexto = (novo: string) => setEdicao({ chave, texto: novo });

  const copiar = async () => {
    await Clipboard.setStringAsync(texto);
    setTextoCopiado(texto);
  };

  return (
    <View style={x.card}>
      <View style={x.headerTop}>
        <View style={x.headerLeft}>
          <View style={x.whatsBadge}>
            <Ionicons name="logo-whatsapp" size={18} color="#25D366" />
          </View>
          <View style={x.headerTitleWrap}>
            <Text style={x.titulo} numberOfLines={1}>
              Scripts para WhatsApp
            </Text>
            <Text style={x.sub} numberOfLines={2}>
              Escolha a situação e o tom. Edite o texto como quiser antes de enviar.
            </Text>
          </View>
        </View>
        <View style={x.countPill}>
          <Text style={x.countPillText} numberOfLines={1}>
            {CENARIOS_WHATSAPP.length} cenários
          </Text>
        </View>
      </View>

      <View style={x.bloco}>
        <Text style={x.label}>SITUAÇÃO</Text>
        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          style={x.chipsScroll}
          contentContainerStyle={x.chipsRow}
        >
          {CENARIOS_WHATSAPP.map((c) => {
            const ativo = c.id === cenario;
            return (
              <TouchableOpacity
                key={c.id}
                style={[x.chip, ativo && x.chipAtivo]}
                onPress={() => setCenario(c.id)}
                activeOpacity={0.8}
              >
                <Ionicons name={c.icon} size={14} color={ativo ? "#FF6B00" : "#A1A1AA"} />
                <Text style={[x.chipTexto, ativo && x.chipTextoAtivo]} numberOfLines={1}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={x.bloco}>
        <Text style={x.label}>TOM DA MENSAGEM</Text>
        <View style={x.tomTrack}>
          {TONS_WHATSAPP.map((t) => {
            const ativo = t.id === tom;
            const partes = t.label.split(" / ");
            const tituloPrincipal = partes.length === 2 ? partes[1] : t.label;
            const subtitulo = partes.length === 2 ? partes[0] : null;
            return (
              <TouchableOpacity
                key={t.id}
                style={[x.tomBtn, ativo && x.tomBtnAtivo]}
                onPress={() => setTom(t.id)}
                activeOpacity={0.8}
              >
                <Text
                  style={[x.tomBtnTitulo, ativo && x.tomBtnTituloAtivo]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                >
                  {tituloPrincipal}
                </Text>
                {subtitulo ? (
                  <Text
                    style={[x.tomBtnSub, ativo && x.tomBtnSubAtivo]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {subtitulo}
                  </Text>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {destinatarios.length > 0 ? (
        <View style={x.bloco}>
          <Text style={x.label}>{cenario === "aluno_sumido" ? "ALUNO EM RISCO" : "PARA QUAL ALUNO"}</Text>
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            style={x.chipsScroll}
            contentContainerStyle={x.chipsRow}
          >
            <TouchableOpacity
              style={[x.chip, !destino && x.chipAtivo]}
              onPress={() => setDestinoId(null)}
              activeOpacity={0.8}
            >
              <Text style={[x.chipTexto, !destino && x.chipTextoAtivo]} numberOfLines={1}>
                Sem nome
              </Text>
            </TouchableOpacity>
            {destinatarios.map((d) => {
              const ativo = d.id === destinoId;
              return (
                <TouchableOpacity
                  key={d.id}
                  style={[x.chip, ativo && x.chipAtivo]}
                  onPress={() => setDestinoId(d.id)}
                  activeOpacity={0.8}
                >
                  <Text style={[x.chipTexto, ativo && x.chipTextoAtivo]} numberOfLines={1}>
                    {primeiroNome(d.nome)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <View style={x.bloco}>
        <View style={x.editorHeader}>
          <Text style={x.label}>MENSAGEM EDITÁVEL</Text>
          {editado ? (
            <TouchableOpacity onPress={() => setTexto(padrao)} hitSlop={8} style={x.restaurar} activeOpacity={0.75}>
              <Ionicons name="refresh" size={12} color="#FF6B00" />
              <Text style={x.restaurarTexto} numberOfLines={1}>
                Restaurar padrão
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <TextInput
          value={texto}
          onChangeText={setTexto}
          multiline
          scrollEnabled
          keyboardAppearance="dark"
          onFocus={() => setEditorFocado(true)}
          onBlur={() => setEditorFocado(false)}
          style={[x.editor, editorFocado && x.editorFocado]}
          placeholderTextColor="#52525B"
          placeholder="Escreva sua mensagem"
        />
      </View>

      <View style={x.acoesRow}>
        <TouchableOpacity
          style={[x.btnSec, copiado && x.btnSecCopiado, textoVazio && x.btnDesabilitado]}
          onPress={copiar}
          activeOpacity={0.8}
          disabled={textoVazio}
        >
          <Ionicons name={copiado ? "checkmark-circle" : "copy-outline"} size={16} color={copiado ? "#00E676" : "#FFF"} />
          <Text style={[x.btnSecTexto, copiado && { color: "#00E676" }]} numberOfLines={1}>
            {copiado ? "Copiado" : "Copiar"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[x.btnWhats, textoVazio && x.btnDesabilitado]}
          onPress={() => abrirWhatsAppComTexto(texto, destino?.telefone)}
          activeOpacity={0.85}
          disabled={textoVazio}
        >
          <Ionicons name="logo-whatsapp" size={16} color="#25D366" />
          <Text style={x.btnWhatsTexto} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
            {destino?.telefone ? `Enviar para ${primeiroNome(destino.nome)}` : "Abrir no WhatsApp"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const x = StyleSheet.create({
  card: {
    backgroundColor: "#111118",
    borderRadius: moderateScale(20),
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
    padding: scale(16),
    marginBottom: verticalScale(18),
    gap: verticalScale(14),
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: scale(8),
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: scale(10),
  },
  whatsBadge: {
    width: scale(36),
    height: scale(36),
    borderRadius: moderateScale(11),
    backgroundColor: "rgba(37, 211, 102, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(37, 211, 102, 0.36)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  headerTitleWrap: { flex: 1, minWidth: 0 },
  titulo: { color: "#FFFFFF", fontSize: moderateScale(15), fontWeight: "900" },
  sub: {
    color: "#A1A1AA",
    fontSize: moderateScale(11.5),
    lineHeight: moderateScale(16),
    marginTop: 2,
  },
  countPill: {
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.36)",
    paddingHorizontal: scale(8),
    paddingVertical: verticalScale(3.5),
    borderRadius: moderateScale(999),
    flexShrink: 0,
  },
  countPillText: {
    color: "#FF6B00",
    fontSize: moderateScale(9.5),
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  bloco: { gap: verticalScale(7) },
  label: {
    color: "#8E8E93",
    fontSize: moderateScale(10),
    fontWeight: "900",
    letterSpacing: 0.9,
  },
  chipsScroll: { marginHorizontal: -scale(16) },
  chipsRow: {
    gap: scale(8),
    paddingHorizontal: scale(16),
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(6),
    minHeight: verticalScale(36),
    paddingVertical: verticalScale(7),
    paddingHorizontal: scale(12),
    borderRadius: moderateScale(999),
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
    backgroundColor: "#171721",
  },
  chipAtivo: {
    borderColor: "#FF6B00",
    borderWidth: 1.4,
    backgroundColor: "rgba(255, 107, 0, 0.16)",
  },
  chipTexto: { color: "#C4C4CE", fontSize: moderateScale(12), fontWeight: "700" },
  chipTextoAtivo: { color: "#FF6B00", fontWeight: "900" },

  tomTrack: {
    flexDirection: "row",
    backgroundColor: "#0B0B11",
    borderRadius: moderateScale(14),
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: scale(4),
    gap: scale(4),
  },
  tomBtn: {
    flex: 1,
    minWidth: 0,
    minHeight: verticalScale(44),
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: verticalScale(6),
    paddingHorizontal: scale(8),
    borderRadius: moderateScale(10),
    borderWidth: 1,
    borderColor: "transparent",
  },
  tomBtnAtivo: {
    backgroundColor: "rgba(255, 107, 0, 0.15)",
    borderColor: "rgba(255, 107, 0, 0.55)",
  },
  tomBtnTitulo: {
    color: "#D4D4DC",
    fontSize: moderateScale(12.5),
    fontWeight: "800",
    textAlign: "center",
  },
  tomBtnTituloAtivo: {
    color: "#FF6B00",
    fontWeight: "900",
  },
  tomBtnSub: {
    color: "#71717A",
    fontSize: moderateScale(10),
    fontWeight: "700",
    marginTop: 1,
    textAlign: "center",
  },
  tomBtnSubAtivo: {
    color: "#FFB27A",
  },

  editorHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: scale(8),
  },
  restaurar: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(4),
    backgroundColor: "rgba(255, 107, 0, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.35)",
    paddingHorizontal: scale(9),
    paddingVertical: verticalScale(4),
    borderRadius: moderateScale(999),
    flexShrink: 0,
  },
  restaurarTexto: { color: "#FF6B00", fontSize: moderateScale(10.5), fontWeight: "900" },
  editor: {
    minHeight: verticalScale(128),
    maxHeight: verticalScale(200),
    borderRadius: moderateScale(14),
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
    borderLeftWidth: 3,
    borderLeftColor: "#25D366",
    backgroundColor: "#0B0B11",
    color: "#F4F4F5",
    fontSize: moderateScale(13),
    lineHeight: moderateScale(19.5),
    padding: scale(13),
    textAlignVertical: "top",
  },
  editorFocado: {
    borderColor: "rgba(255, 107, 0, 0.65)",
    borderLeftColor: "#FF6B00",
    backgroundColor: "#0E0E16",
  },

  acoesRow: { flexDirection: "row", gap: scale(10) },
  btnSec: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(6),
    minHeight: verticalScale(44),
    paddingVertical: verticalScale(10),
    paddingHorizontal: scale(14),
    borderRadius: moderateScale(12),
    backgroundColor: "#171721",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    flexShrink: 0,
  },
  btnSecCopiado: {
    borderColor: "rgba(0, 230, 118, 0.45)",
    backgroundColor: "rgba(0, 230, 118, 0.10)",
  },
  btnSecTexto: { color: "#FFFFFF", fontSize: moderateScale(12.5), fontWeight: "800" },
  btnWhats: {
    flex: 1,
    minWidth: 0,
    minHeight: verticalScale(44),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(6),
    paddingVertical: verticalScale(10),
    paddingHorizontal: scale(12),
    borderRadius: moderateScale(12),
    borderWidth: 1.4,
    borderColor: "rgba(37, 211, 102, 0.50)",
    backgroundColor: "rgba(37, 211, 102, 0.12)",
    overflow: "hidden",
  },
  btnWhatsTexto: {
    color: "#25D366",
    fontSize: moderateScale(12.5),
    fontWeight: "900",
    flexShrink: 1,
  },
  btnDesabilitado: { opacity: 0.45 },
});
