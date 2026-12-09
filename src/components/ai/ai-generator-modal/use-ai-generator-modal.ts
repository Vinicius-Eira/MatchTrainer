import { useEffect, useRef, useState } from "react";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import { useEntitlements } from "../../../contexts/entitlements-context";
import type { FeedbackModalVariant } from "../../ui/feedback-modal";

export interface AITrainingParams {
  isImport: boolean;
  nivel?: string;
  objetivo?: string;
  frequencia?: number;
  semanas?: number;
  restricoes?: string;
  base64Image?: string;
  imageMimeType?: string;
  pdfBase64?: string;
  pdfName?: string;
  csvContent?: string;
  csvName?: string;
  rawText?: string;
}

export const AI_NIVEIS = ["Iniciante", "Intermediário", "Avançado"];
export const AI_OBJETIVOS = ["Hipertrofia", "Emagrecimento", "Força", "Condicionamento"];
export const AI_FREQUENCIAS = [2, 3, 4, 5, 6];
export const AI_SEMANAS = [1, 2, 3, 4, 6, 8];

export const AI_PROMPT_SUGESTOES = [
  "Treino rápido (40 min)",
  "Sem impacto nos joelhos",
  "Apenas halteres e máquinas",
  "Foco em glúteos e posterior",
  "Incluir bi-set ou drop-set",
];

const MAX_CSV_BYTES = 1 * 1024 * 1024;
const MAX_CSV_CHARS = 60000;

interface LocalFeedbackState {
  visible: boolean;
  variant: FeedbackModalVariant;
  title: string;
  message: string;
}

interface UseAIGeneratorModalParams {
  visible: boolean;
  isLoading: boolean;
  onClose: () => void;
  onGenerate: (params: AITrainingParams) => void;
  onClearError?: () => void;
  initialMode?: "import" | "manual";
}

function cleanBase64(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/^data:[^;]+;base64,/i, "").trim();
  return cleaned.length > 0 ? cleaned : null;
}

function resolveImageMimeType(asset: ImagePicker.ImagePickerAsset): string {
  if (asset.mimeType && /^image\/(jpeg|jpg|png|webp)$/i.test(asset.mimeType)) {
    return asset.mimeType.toLowerCase() === "image/jpg" ? "image/jpeg" : asset.mimeType.toLowerCase();
  }
  const uriLower = String(asset.uri || "").toLowerCase();
  if (uriLower.endsWith(".png")) return "image/png";
  if (uriLower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export function useAIGeneratorModal({
  visible,
  isLoading,
  onClose,
  onGenerate,
  onClearError,
  initialMode,
}: UseAIGeneratorModalParams) {
  const { refreshEntitlements } = useEntitlements();
  const [mode, setMode] = useState<"import" | "manual">(initialMode || "manual");
  const [aberturaAnterior, setAberturaAnterior] = useState({ visible, initialMode });
  const isMountedRef = useRef(true);

  if (aberturaAnterior.visible !== visible || aberturaAnterior.initialMode !== initialMode) {
    setAberturaAnterior({ visible, initialMode });
    if (visible && initialMode) setMode(initialMode);
  }

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (visible) {
      refreshEntitlements().catch(() => {});
    }
  }, [visible, refreshEntitlements]);

  const [nivel, setNivel] = useState("Iniciante");
  const [objetivo, setObjetivo] = useState("Hipertrofia");
  const [frequencia, setFrequencia] = useState(3);
  const [semanas, setSemanas] = useState(1);
  const [restricoes, setRestricoes] = useState("");

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [base64Image, setBase64Image] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");
  const [pdfName, setPdfName] = useState<string | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [csvName, setCsvName] = useState<string | null>(null);
  const [csvContent, setCsvContent] = useState<string | null>(null);
  const [rawText, setRawText] = useState("");

  const [localFeedback, setLocalFeedback] = useState<LocalFeedbackState>({
    visible: false,
    variant: "warning",
    title: "",
    message: "",
  });

  const openLocalFeedback = (variant: FeedbackModalVariant, title: string, message: string) => {
    setLocalFeedback({ visible: true, variant, title, message });
  };

  const closeLocalFeedback = () => {
    setLocalFeedback((prev) => ({ ...prev, visible: false }));
  };

  const handleCloseModal = () => {
    if (isLoading) return;
    onClearError?.();
    onClose();
  };

  const clearSelectedImage = () => {
    setImageUri(null);
    setBase64Image(null);
  };

  const clearSelectedPdf = () => {
    setPdfName(null);
    setPdfBase64(null);
  };

  const clearSelectedCsv = () => {
    setCsvName(null);
    setCsvContent(null);
  };

  const appendRestricaoSugestao = (sugestao: string) => {
    setRestricoes((prev) => {
      const atual = prev.trim();
      if (!atual) return sugestao;
      if (atual.toLowerCase().includes(sugestao.toLowerCase())) return prev;
      return `${atual}. ${sugestao}`;
    });
  };

  const handlePickImage = async (useCamera: boolean = false) => {
    try {
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.6,
        base64: true,
      };

      let result;
      if (useCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== "granted") {
          openLocalFeedback(
            "warning",
            "Permissão da Câmera",
            "Autorize o acesso à câmera nas configurações para fotografar a ficha."
          );
          return;
        }
        result = await ImagePicker.launchCameraAsync(options);
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
          openLocalFeedback(
            "warning",
            "Permissão da Galeria",
            "Autorize o acesso às fotos nas configurações para importar uma imagem."
          );
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync(options);
      }

      if (!isMountedRef.current) return;
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const pureBase64 = cleanBase64(asset.base64);
        if (!pureBase64) {
          openLocalFeedback(
            "danger",
            "Imagem Inválida",
            "Não foi possível ler os dados dessa imagem. Tente escolher outra foto."
          );
          return;
        }
        setImageUri(asset.uri);
        setBase64Image(pureBase64);
        setImageMimeType(resolveImageMimeType(asset));
        setPdfName(null);
        setPdfBase64(null);
        setCsvName(null);
        setCsvContent(null);
        onClearError?.();
      }
    } catch {
      openLocalFeedback(
        "danger",
        "Erro ao Carregar Foto",
        "Não foi possível abrir a imagem selecionada. Tente novamente."
      );
    }
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
      });

      if (!isMountedRef.current) return;
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        if (file.size && file.size > 5 * 1024 * 1024) {
          openLocalFeedback("warning", "PDF Muito Grande", "Escolha um arquivo PDF de até 5 MB para leitura rápida.");
          return;
        }
        const base64Raw = await FileSystem.readAsStringAsync(file.uri, { encoding: "base64" });
        if (!isMountedRef.current) return;
        const purePdf = cleanBase64(base64Raw);
        if (!purePdf) {
          openLocalFeedback("danger", "PDF Vazio", "Não foi possível ler o conteúdo deste PDF.");
          return;
        }
        setPdfName(file.name);
        setPdfBase64(purePdf);
        setImageUri(null);
        setBase64Image(null);
        setCsvName(null);
        setCsvContent(null);
        onClearError?.();
      }
    } catch {
      openLocalFeedback("danger", "Erro no PDF", "Não foi possível carregar o arquivo PDF selecionado.");
    }
  };

  const handlePickCsv = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "text/csv",
          "text/comma-separated-values",
          "application/csv",
          "text/plain",
          "application/vnd.ms-excel",
        ],
        copyToCacheDirectory: true,
      });

      if (!isMountedRef.current) return;
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        const lowerName = String(file.name || "").toLowerCase();

        if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) {
          openLocalFeedback(
            "warning",
            "Exporte como CSV",
            "No Excel ou Google Planilhas, salve ou exporte o arquivo no formato .CSV antes de importar."
          );
          return;
        }

        if (file.size && file.size > MAX_CSV_BYTES) {
          openLocalFeedback("warning", "Planilha Muito Grande", "Escolha um arquivo CSV de até 1 MB.");
          return;
        }

        const contentRaw = await FileSystem.readAsStringAsync(file.uri, { encoding: "utf8" });
        if (!isMountedRef.current) return;
        const cleaned = String(contentRaw || "")
          .replace(/^\uFEFF/, "")
          .trim();

        if (!cleaned) {
          openLocalFeedback("danger", "Planilha Vazia", "Não encontramos dados dentro deste arquivo CSV.");
          return;
        }

        setCsvName(file.name || "treino.csv");
        setCsvContent(cleaned.slice(0, MAX_CSV_CHARS));
        setImageUri(null);
        setBase64Image(null);
        setPdfName(null);
        setPdfBase64(null);
        onClearError?.();
      }
    } catch {
      openLocalFeedback(
        "danger",
        "Erro na Planilha",
        "Não foi possível ler o arquivo CSV selecionado. Verifique se ele está salvo em formato CSV (UTF-8)."
      );
    }
  };

  const handleGenerate = () => {
    if (isLoading) return;
    onClearError?.();

    if (mode === "import") {
      if (!base64Image && !pdfBase64 && !csvContent && !rawText.trim()) {
        openLocalFeedback(
          "warning",
          "Envie uma Ficha",
          "Tire uma foto, escolha da galeria, anexe um PDF/CSV ou cole o texto para a IA extrair."
        );
        return;
      }
      onGenerate({
        isImport: true,
        base64Image: base64Image || undefined,
        imageMimeType: base64Image ? imageMimeType : undefined,
        pdfBase64: pdfBase64 || undefined,
        pdfName: pdfName || undefined,
        csvContent: csvContent || undefined,
        csvName: csvName || undefined,
        rawText: rawText.trim() || undefined,
      });
    } else {
      onGenerate({ isImport: false, nivel, objetivo, frequencia, semanas, restricoes });
    }
  };

  return {
    mode,
    setMode,
    nivel,
    setNivel,
    objetivo,
    setObjetivo,
    frequencia,
    setFrequencia,
    semanas,
    setSemanas,
    restricoes,
    setRestricoes,
    imageUri,
    pdfName,
    csvName,
    rawText,
    setRawText,
    localFeedback,
    closeLocalFeedback,
    handleCloseModal,
    clearSelectedImage,
    clearSelectedPdf,
    clearSelectedCsv,
    appendRestricaoSugestao,
    handlePickImage,
    handlePickDocument,
    handlePickCsv,
    handleGenerate,
  };
}