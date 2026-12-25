import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../../components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { supabase } from "../../../services/supabase";
import { theme } from "../../../theme/theme";

import { safeTopSpace } from "../../../utils/responsive";
async function buscarConversasAluno() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("conexoes")
    .select("*, personals(nome, foto_url, cidade)")
    .eq("usuario_id", user.id)
    .in("status", ["em_contato", "aguardando_personal", "aguardando_assinatura", "aguardando_aluno", "aluno_ativo"])
    .order("atualizado_em", { ascending: false });

  if (error) throw error;
  return data || [];
}

export function Messages({ navigation }: any) {
  const [conversas, setConversas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let ativo = true;

    const carregar = () => {
      buscarConversasAluno()
        .then((data) => {
          if (ativo) setConversas(data);
        })
        .catch((error) => {
          console.error("Erro ao carregar conversas:", error);
        })
        .finally(() => {
          if (ativo) setLoading(false);
        });
    };

    carregar();
    const unsubscribe = navigation.addListener("focus", carregar);

    return () => {
      ativo = false;
      unsubscribe();
    };
  }, [navigation]);

  const getStatusLabel = (status: string) => {
    if (status === "aluno_ativo") return "🟢 Treinador Ativo";
    if (status === "aguardando_assinatura" || status === "aguardando_aluno") return "📄 Proposta pronta para assinar";
    if (status === "aguardando_personal") return "🟡 Aguardando proposta do Personal";
    return "🟠 Em negociação";
  };

  const renderItem = ({ item }: any) => {
    const fotoUrl = item.personals?.foto_url;
    const nomePersonal = item.personals?.nome || "Treinador";
    const mostrarImagem = Boolean(fotoUrl) && !failedAvatars[item.id];
    const inicial = String(nomePersonal).trim().charAt(0).toUpperCase();

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() =>
          navigation.navigate("Chat", {
            conexaoId: item.id,
            nomeOutro: nomePersonal,
            fotoOutro: fotoUrl,
            tipoUsuarioLogado: "aluno",
          })
        }
      >
        {mostrarImagem ? (
          <Image
            source={{ uri: fotoUrl }}
            style={styles.avatar}
            onError={() => setFailedAvatars((prev) => ({ ...prev, [item.id]: true }))}
          />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            {inicial ? (
              <Text style={styles.avatarInitial}>{inicial}</Text>
            ) : (
              <Ionicons name="person" size={22} color="#71717A" />
            )}
          </View>
        )}
        <View style={styles.info}>
          <Text style={styles.nome}>{nomePersonal}</Text>
          <Text
            style={[
              styles.status,
              (item.status === "aguardando_assinatura" || item.status === "aguardando_aluno") && { color: "#00E676" },
            ]}
          >
            {getStatusLabel(item.status)}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#555" />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <BlurView intensity={90} tint="dark" style={styles.header}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={styles.headerTitle}>Mensagens</Text>
      </BlurView>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FF6B00" />
        </View>
      ) : (
        <FlatList
          data={conversas}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.iconEmptyBg}>
                <Ionicons name="chatbubbles-outline" size={40} color="#FF6B00" />
              </View>
              <Text style={styles.emptyTitle}>Sua caixa está vazia</Text>
              <Text style={styles.emptyText}>Você ainda não iniciou nenhuma conversa com treinadores.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0D0D0D" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: safeTopSpace(Platform.OS === "ios" ? 60 : 40),
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  headerTitle: { flexShrink: 1, color: "#FFF", fontSize: 17, fontFamily: theme.fonts.title, letterSpacing: 0.5 },
  list: { padding: 20 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111",
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#222",
  },
  avatar: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: "rgba(255,107,0,0.3)" },
  avatarFallback: { backgroundColor: "#1A1A22", justifyContent: "center", alignItems: "center" },
  avatarInitial: { color: "#FF6B00", fontSize: 20, fontWeight: "900" },
  info: { flex: 1, marginLeft: 16 },
  nome: { color: "#FFF", fontSize: 16, fontWeight: "bold", marginBottom: 4, letterSpacing: 0.3 },
  status: { color: "#888", fontSize: 13, fontWeight: "600" },

  empty: { alignItems: "center", marginTop: 80, paddingHorizontal: 20 },
  iconEmptyBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,107,0,0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(255,107,0,0.2)",
  },
  emptyTitle: { color: "#FFF", fontSize: 18, fontFamily: theme.fonts.title, marginBottom: 8 },
  emptyText: { color: "#888", fontSize: 14, textAlign: "center", lineHeight: 22 },
});