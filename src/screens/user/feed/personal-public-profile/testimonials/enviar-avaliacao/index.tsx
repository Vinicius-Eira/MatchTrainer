import React from "react";
import { ActivityIndicator, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../../../../../../components/ui/text";
import { useEnviarAvaliacao } from "./use-enviar-avaliacao";
import { styles } from "./styles";

interface EnviarAvaliacaoProps {
  personalId: string | null | undefined;
  accent?: string;
  onEnviada?: () => void;
}

const LIMITE_COMENTARIO = 600;

function Estrelas({ valor, accent, onSelect, tamanho = 30 }: { valor: number; accent: string; onSelect?: (n: number) => void; tamanho?: number }) {
  return (
    <View style={styles.estrelasRow}>
      {[1, 2, 3, 4, 5].map((n) => (
        <TouchableOpacity
          key={n}
          disabled={!onSelect}
          onPress={() => onSelect?.(n)}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          accessibilityRole="button"
          accessibilityLabel={`${n} estrela${n > 1 ? "s" : ""}`}
        >
          <Ionicons name={n <= valor ? "star" : "star-outline"} size={tamanho} color={accent} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function EnviarAvaliacao({ personalId, accent = "#FF6B00", onEnviada }: EnviarAvaliacaoProps) {
  const { resumo, falhaCarga, carregar, nota, setNota, comentario, setComentario, enviando, erro, enviar } =
    useEnviarAvaliacao(personalId, onEnviada);

  if (!resumo) {
    if (!falhaCarga) return null;
    return (
      <View style={styles.card}>
        <Text style={styles.erro}>Não foi possível verificar se você pode avaliar este personal.</Text>
        <TouchableOpacity style={[styles.botao, { backgroundColor: accent }]} onPress={carregar} activeOpacity={0.85}>
          <Text style={styles.botaoTexto}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (resumo.minhaAvaliacao) {
    const minha = resumo.minhaAvaliacao;
    return (
      <View style={styles.card}>
        <View style={styles.jaAvaliouHeader}>
          <Ionicons name="checkmark-circle" size={18} color="#00E676" />
          <Text style={styles.titulo}>Você já avaliou este personal</Text>
        </View>
        <Estrelas valor={minha.nota} accent={accent} tamanho={18} />
        {minha.comentario ? <Text style={styles.comentarioEnviado}>{minha.comentario}</Text> : null}
        {minha.criado_em ? (
          <Text style={styles.sub}>Enviada em {new Date(minha.criado_em).toLocaleDateString("pt-BR")}</Text>
        ) : null}
      </View>
    );
  }

  if (!resumo.podeAvaliar) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.titulo}>Avalie seu personal</Text>
      <Text style={styles.sub}>Avaliação verificada: cada aluno pode avaliar uma única vez.</Text>
      <Estrelas valor={nota} accent={accent} onSelect={setNota} />
      <TextInput
        style={styles.input}
        value={comentario}
        onChangeText={(t) => setComentario(t.slice(0, LIMITE_COMENTARIO))}
        placeholder="Conte como foi sua experiência (opcional)"
        placeholderTextColor="#52525B"
        multiline
        maxLength={LIMITE_COMENTARIO}
        editable={!enviando}
      />
      <Text style={styles.contador}>
        {comentario.length}/{LIMITE_COMENTARIO}
      </Text>
      {erro ? <Text style={styles.erro}>{erro}</Text> : null}
      <TouchableOpacity
        style={[styles.botao, { backgroundColor: accent, opacity: enviando ? 0.5 : 1 }]}
        onPress={enviar}
        disabled={enviando}
        activeOpacity={0.85}
      >
        {enviando ? <ActivityIndicator color="#FFF" /> : <Text style={styles.botaoTexto}>Enviar avaliação</Text>}
      </TouchableOpacity>
    </View>
  );
}
