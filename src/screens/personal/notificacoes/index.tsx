import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, FlatList, RefreshControl, TouchableOpacity, View } from "react-native";
import { BotaoVoltar } from "../../../components/ui/botao-voltar";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { Text } from "../../../components/ui/text";
import type { NotificacaoPersonal } from "../../../services/notificacoes/notificacoes-personal-service";
import { theme } from "../../../theme/theme";
import { moderateScale } from "../../../utils/responsive";
import { styles } from "./styles";
import { useNotificacoes } from "./use-notificacoes";

function formatarData(iso: string): string {
  const data = new Date(iso);
  const dia = data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const hora = data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `${dia} às ${hora}`;
}

export function NotificacoesPersonal({ navigation }: any) {
  const n = useNotificacoes(navigation);

  const renderItem = ({ item }: { item: NotificacaoPersonal }) => {
    const naoLida = !item.lida_em;
    const critica = item.tipo === "ENCERRAMENTO_IMEDIATO_24H";

    return (
      <TouchableOpacity
        style={[styles.card, naoLida && styles.cardNaoLido]}
        onPress={() => n.abrirNotificacao(item)}
        disabled={n.abrindoId !== null}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`${naoLida ? "Não lida. " : ""}${item.titulo}. ${item.mensagem}`}
      >
        <View style={[styles.icone, critica && styles.iconeCritico]}>
          {n.abrindoId === item.id ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <Ionicons
              name={critica ? "close-circle-outline" : "hourglass-outline"}
              size={moderateScale(20)}
              color={critica ? theme.colors.danger : theme.colors.primary}
            />
          )}
        </View>
        <View style={styles.cardConteudo}>
          <View style={styles.cardTopo}>
            <Text style={styles.cardTitulo} numberOfLines={2}>
              {item.titulo}
            </Text>
            {naoLida ? <View style={styles.pontoNaoLido} /> : null}
          </View>
          <Text style={styles.cardMensagem}>{item.mensagem}</Text>
          <Text style={styles.cardData}>{formatarData(item.criado_em)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <BotaoVoltar onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitulo} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
          Notificações
        </Text>
        <View style={styles.headerEspaco} />
      </View>

      <FlatList
        data={n.itens}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.lista}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={n.refreshing}
            onRefresh={n.onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        ListHeaderComponent={
          n.naoLidas > 0 ? (
            <View style={styles.barraNaoLidas}>
              <Text style={styles.contador} numberOfLines={1}>
                {n.naoLidas === 1 ? "1 não lida" : `${n.naoLidas} não lidas`}
              </Text>
              <TouchableOpacity style={styles.btnMarcarTodas} onPress={n.marcarTodasComoLidas} activeOpacity={0.75}>
                <Text style={styles.btnMarcarTodasTexto}>Marcar todas como lidas</Text>
              </TouchableOpacity>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={styles.vazio}>
            {!n.carregada ? (
              <ActivityIndicator size="large" color={theme.colors.primary} />
            ) : (
              <>
                <Ionicons
                  name={n.erro ? "cloud-offline-outline" : "notifications-off-outline"}
                  size={moderateScale(38)}
                  color="#52525B"
                />
                <Text style={styles.vazioTitulo}>
                  {n.erro ? "Não foi possível carregar" : "Nenhuma notificação"}
                </Text>
                <Text style={styles.vazioTexto}>
                  {n.erro
                    ? "Verifique sua conexão e puxe a tela para baixo para tentar de novo."
                    : "Avisos sobre o encerramento de parcerias aparecem aqui."}
                </Text>
              </>
            )}
          </View>
        }
      />

      <FeedbackModal
        visible={n.aviso.visible}
        variant={n.aviso.variant}
        title={n.aviso.title}
        message={n.aviso.message}
        confirmText="Entendi"
        onConfirm={n.fecharAviso}
      />
    </View>
  );
}
