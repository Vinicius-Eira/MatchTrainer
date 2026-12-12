import { Linking } from "react-native";

export const URL_TERMOS_DE_USO = "https://matchtrainer.com.br/termos";
export const URL_POLITICA_PRIVACIDADE = "https://matchtrainer.com.br/privacidade";

export type DocumentoLegal = "termos" | "privacidade";

const URL_POR_DOCUMENTO: Record<DocumentoLegal, string> = {
  termos: URL_TERMOS_DE_USO,
  privacidade: URL_POLITICA_PRIVACIDADE,
};

export async function abrirDocumentoLegal(
  documento: DocumentoLegal,
  navigation: { navigate: (rota: string, params?: object) => void },
  origem: string
): Promise<void> {
  try {
    await Linking.openURL(URL_POR_DOCUMENTO[documento]);
  } catch (err) {
    console.log("[Legal] Falha ao abrir no navegador externo:", err);
    navigation.navigate("TermosDeUso", { somenteLeitura: true, origem });
  }
}
