import React, { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import { Botao } from "../../../../components/ui/botao";
import { BotaoVoltar } from "../../../../components/ui/botao-voltar";
import { Chip } from "../../../../components/ui/chip";
import { ScreenContainer } from "../../../../components/ui/screen-container";
import { Text } from "../../../../components/ui/text";
import { mostrarToast } from "../../../../components/ui/toast";
import type { ResumoVitoria } from "../../../../services/treino/finalizar-treino";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { abrirGaleria } from "../../../../utils/abrir-galeria";
import { tatil } from "../../../../utils/haptics";
import { useResponsive } from "../../../../utils/responsive";
import {
  ALTURA_CARD,
  CardTreino,
  LARGURA_CARD,
  type EstiloCard,
  type FormatoCard,
  type MetricaCard,
} from "./components/card-treino";

const FORMATOS: { id: FormatoCard; rotulo: string }[] = [
  { id: "stories", rotulo: "Stories 9:16" },
  { id: "feed", rotulo: "Feed 1:1" },
];

const ESTILOS: { id: EstiloCard; rotulo: string; icone: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { id: "escuro", rotulo: "Escuro", icone: "moon-outline" },
  { id: "foto", rotulo: "Foto do espelho", icone: "camera-outline" },
  { id: "mapa", rotulo: "Mapa muscular", icone: "body-outline" },
  { id: "minimal", rotulo: "Minimal", icone: "remove-outline" },
];

const METRICAS: { id: MetricaCard; rotulo: string }[] = [
  { id: "duracao", rotulo: "Duração" },
  { id: "volume", rotulo: "Volume" },
  { id: "series", rotulo: "Séries" },
  { id: "recordes", rotulo: "Recordes" },
  { id: "grupos", rotulo: "Grupos" },
];

export function CompartilharTreino({ route, navigation }: any) {
  const resumo: ResumoVitoria | null = route?.params?.resumo ?? null;
  const accent = usePlanAccent();
  const { width, height, horizontalPadding, insets } = useResponsive();
  const cardRef = useRef<React.ComponentRef<typeof View>>(null);
  const [formato, setFormato] = useState<FormatoCard>("stories");
  const [estilo, setEstilo] = useState<EstiloCard>("escuro");
  const [metricas, setMetricas] = useState<MetricaCard[]>(["duracao", "volume", "series", "recordes", "grupos"]);
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);

  if (!resumo) {
    return (
      <ScreenContainer edges={["top", "bottom", "left", "right"]} contentContainerStyle={styles.vazio}>
        <Text variant="body" tone="secondary">
          Nada para compartilhar agora.
        </Text>
        <Botao title="Voltar" variant="secondary" onPress={() => navigation.goBack()} />
      </ScreenContainer>
    );
  }

  const alturaCard = ALTURA_CARD[formato];
  const larguraDisponivel = Math.min(width - horizontalPadding * 2, 420);
  const alturaDisponivel = Math.max(240, height * (formato === "stories" ? 0.5 : 0.4));
  const escala = Math.min(larguraDisponivel / LARGURA_CARD, alturaDisponivel / alturaCard);

  const alternarMetrica = (id: MetricaCard) => {
    tatil.selecao();
    setMetricas((atual) => (atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]));
  };

  const escolherFoto = async (origem: "galeria" | "camera") => {
    try {
      let resultado: ImagePicker.ImagePickerResult;
      if (origem === "camera") {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== "granted") {
          mostrarToast({ message: "Autorize a câmera nas configurações para tirar a foto.", tone: "aviso" });
          return;
        }
        resultado = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.9 });
      } else {
        resultado = await abrirGaleria({ mediaTypes: ["images"], quality: 0.9 });
      }
      const uri = !resultado.canceled ? resultado.assets?.[0]?.uri : null;
      if (uri) {
        setFotoUri(uri);
        setEstilo("foto");
        tatil.sucesso();
      }
    } catch {
      mostrarToast({ message: "Não foi possível abrir a foto agora.", tone: "aviso" });
    }
  };

  const compartilhar = async () => {
    if (!cardRef.current || exportando) return;
    setExportando(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        mostrarToast({ message: "Compartilhamento indisponível neste aparelho.", tone: "aviso" });
        return;
      }
      const uri = await captureRef(cardRef, {
        format: "png",
        quality: 1,
        width: 1080,
        height: formato === "stories" ? 1920 : 1080,
        result: "tmpfile",
      });
      await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: "Compartilhar treino" });
      tatil.sucesso();
    } catch {
      mostrarToast({ message: "Não foi possível gerar a imagem agora.", tone: "aviso" });
    } finally {
      setExportando(false);
    }
  };

  const header = (
    <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
      <BotaoVoltar onPress={() => navigation.goBack()} />
      <Text variant="title" tone="primary" style={styles.flex} numberOfLines={1}>
        Compartilhar treino
      </Text>
    </View>
  );

  const footer = (
    <View style={[styles.footer, { paddingHorizontal: horizontalPadding, paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
      <Botao
        title="Compartilhar"
        variant="solid"
        fullWidth
        loading={exportando}
        iconLeft={<Ionicons name="share-social" size={18} color={accent.onPrimary} />}
        onPress={compartilhar}
      />
    </View>
  );

  return (
    <ScreenContainer scroll header={header} footer={footer} contentContainerStyle={styles.conteudo}>
      <View style={[styles.previa, { width: LARGURA_CARD * escala, height: alturaCard * escala }]}>
        <CardTreino
          ref={cardRef}
          resumo={resumo}
          formato={formato}
          estilo={estilo}
          metricas={metricas}
          fotoUri={fotoUri}
          cor={accent.primary}
          escala={escala}
        />
      </View>

      <View style={styles.bloco}>
        <Text variant="label" tone="secondary">
          Formato
        </Text>
        <View style={styles.chips}>
          {FORMATOS.map((item) => (
            <Chip key={item.id} label={item.rotulo} selected={formato === item.id} onPress={() => setFormato(item.id)} />
          ))}
        </View>
      </View>

      <View style={styles.bloco}>
        <Text variant="label" tone="secondary">
          Estilo
        </Text>
        <View style={styles.chips}>
          {ESTILOS.map((item) => (
            <Chip
              key={item.id}
              label={item.rotulo}
              icon={item.icone}
              selected={estilo === item.id}
              onPress={() => setEstilo(item.id)}
            />
          ))}
        </View>
        {estilo === "foto" ? (
          <View style={styles.fotoAcoes}>
            <Botao
              title={fotoUri ? "Trocar da galeria" : "Escolher da galeria"}
              variant="secondary"
              size="sm"
              style={styles.flex}
              iconLeft={<Ionicons name="images-outline" size={16} color={tokens.text.primary} />}
              onPress={() => escolherFoto("galeria")}
            />
            <Botao
              title="Tirar agora"
              variant="secondary"
              size="sm"
              style={styles.flex}
              iconLeft={<Ionicons name="camera-outline" size={16} color={tokens.text.primary} />}
              onPress={() => escolherFoto("camera")}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.bloco}>
        <Text variant="label" tone="secondary">
          O que mostrar
        </Text>
        <View style={styles.chips}>
          {METRICAS.map((item) => (
            <Chip
              key={item.id}
              label={item.rotulo}
              selected={metricas.includes(item.id)}
              disabled={item.id === "recordes" && resumo.recordes.length === 0}
              onPress={() => alternarMetrica(item.id)}
            />
          ))}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  vazio: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    paddingTop: tokens.spacing.sm,
    paddingBottom: tokens.spacing.sm,
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  conteudo: {
    gap: tokens.spacing.lg,
    paddingTop: tokens.spacing.sm,
    paddingBottom: tokens.spacing.lg,
  },
  previa: {
    alignSelf: "center",
    overflow: "hidden",
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.borders.default,
  },
  bloco: {
    gap: tokens.spacing.sm,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
  },
  fotoAcoes: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  footer: {
    paddingTop: tokens.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: tokens.borders.subtle,
    backgroundColor: tokens.surfaces.canvas,
  },
});
