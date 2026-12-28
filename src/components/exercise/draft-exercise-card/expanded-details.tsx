import React, { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../../ui/text";
import { Feather, Ionicons } from "@expo/vector-icons";
import { isYouTubeUrl, validarYouTubeUrl } from "../../../utils/youtube";
import { styles } from "./styles";

const TECHNIQUE_OPTIONS = ["Normal", "Bi-Set", "Drop-Set", "Superset", "Rest-Pause"];

interface DraftExerciseExpandedDetailsProps {
  exercise: any;
  currentTechnique: string;
  isUploading: boolean;
  uploadStatusText?: string | null;
  onUpdate: (field: string, value: string | number) => void;
  onUploadGallery: () => void;
  onFeedback: (variant: "success" | "warning", title: string, message: string) => void;
  modoAutonomo?: boolean;
}

export function DraftExerciseExpandedDetails({
  exercise,
  currentTechnique,
  isUploading,
  uploadStatusText,
  onUpdate,
  onUploadGallery,
  onFeedback,
  modoAutonomo = false,
}: DraftExerciseExpandedDetailsProps) {
  const existingMedia = typeof exercise?.custom_media_url === "string" && exercise.custom_media_url
    ? exercise.custom_media_url
    : typeof exercise?.video_url === "string"
      ? exercise.video_url
      : "";
  const [ytInput, setYtInput] = useState(isYouTubeUrl(existingMedia) ? existingMedia : "");
  const [midiaAnterior, setMidiaAnterior] = useState(exercise?.custom_media_url);

  if (midiaAnterior !== exercise?.custom_media_url) {
    setMidiaAnterior(exercise?.custom_media_url);
    const customUrl = typeof exercise?.custom_media_url === "string" ? exercise.custom_media_url : "";
    if (isYouTubeUrl(customUrl)) {
      setYtInput(customUrl);
    }
  }

  const ytTrimmed = ytInput.trim();
  const ytCheck = ytTrimmed ? validarYouTubeUrl(ytTrimmed) : null;
  const publicNoteValue = typeof exercise?.public_note === "string" ? exercise.public_note : "";
  const privateNoteValue = typeof exercise?.private_note === "string" ? exercise.private_note : "";

  const handleApplyYouTube = () => {
    if (!ytTrimmed) {
      onFeedback("warning", "Link Vazio", "Cole um link do YouTube antes de aplicar.");
      return;
    }
    if (!ytCheck?.valido) {
      onFeedback("warning", "Link Inválido", ytCheck?.erro || "Informe um link válido do YouTube.");
      return;
    }
    onUpdate("custom_media_url", ytTrimmed);
    onFeedback("success", "YouTube Vinculado", "Link do YouTube aplicado a este exercício!");
  };

  return (
    <View style={styles.expandedArea}>
      {modoAutonomo ? null : (
      <View style={styles.detailGroup}>
        <View style={styles.detailHeader}>
          <Ionicons name="logo-youtube" size={16} color="#FF0000" />
          <Text style={[styles.detailLabel, { color: "#FFFFFF" }]}>Vídeo de Demonstração (YouTube ou Galeria)</Text>
        </View>
        <View style={styles.ytRow}>
          <View
            style={[
              styles.ytInputWrap,
              ytCheck && !ytCheck.valido && { borderColor: "#FF3B30" },
              ytCheck?.valido && { borderColor: "#00E676" },
            ]}
          >
            <TextInput
              style={styles.ytInput}
              placeholder="Cole o link do YouTube aqui"
              placeholderTextColor="#555"
              value={ytInput}
              onChangeText={setYtInput}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              keyboardAppearance="dark"
            />
            {ytCheck?.valido ? (
              <Ionicons name="checkmark-circle" size={18} color="#00E676" />
            ) : ytTrimmed ? (
              <Ionicons name="close-circle" size={18} color="#FF3B30" />
            ) : null}
          </View>
          <TouchableOpacity style={styles.ytApplyBtn} onPress={handleApplyYouTube} activeOpacity={0.8}>
            <Text style={styles.ytApplyBtnText}>Aplicar</Text>
          </TouchableOpacity>
        </View>
        {ytCheck && !ytCheck.valido ? (
          <Text style={styles.ytErrorText}>{ytCheck.erro}</Text>
        ) : (
          <TouchableOpacity
            style={styles.galleryLinkBtn}
            onPress={onUploadGallery}
            disabled={isUploading}
            activeOpacity={0.75}
          >
            <Feather name="upload-cloud" size={13} color="#FF6B00" />
            <Text style={styles.galleryLinkText}>
              {isUploading ? uploadStatusText || "Preparando vídeo..." : "Ou enviar vídeo da galeria (até 15s)"}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      )}

      <View style={styles.detailGroup}>
        <View style={styles.detailHeader}>
          <Ionicons name="repeat-outline" size={16} color="#FF6B00" />
          <Text style={[styles.detailLabel, { color: "#FF6B00" }]}>Técnica (Bi-Set / Drop-Set / Superset)</Text>
        </View>
        <View style={styles.techniqueRow}>
          {TECHNIQUE_OPTIONS.map((tech) => {
            const selected = currentTechnique === tech;
            return (
              <TouchableOpacity
                key={tech}
                onPress={() => onUpdate("technique", tech)}
                style={[styles.techPill, selected && styles.techPillActive]}
              >
                <Text style={[styles.techPillText, selected && styles.techPillTextActive]}>{tech}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.detailGroup}>
        <View style={styles.detailHeader}>
          <Ionicons name="eye" size={16} color="#00E676" />
          <Text style={[styles.detailLabel, { color: "#00E676" }]}>
            {modoAutonomo ? "Nota Fixa (aparece no seu treino)" : "Nota Pública (O Aluno vê no treino)"}
          </Text>
        </View>
        <TextInput
          style={[styles.textArea, { borderColor: "rgba(0, 230, 118, 0.3)" }]}
          placeholder={modoAutonomo ? "Ex: Banco no 3, pegada fechada." : "Ex: Foque na descida lenta. Mantenha o abdômen contraído."}
          placeholderTextColor="#555"
          multiline
          textAlignVertical="top"
          value={publicNoteValue}
          onChangeText={(text) => onUpdate("public_note", text)}
        />
      </View>

      {modoAutonomo ? null : (
      <View style={styles.detailGroup}>
        <View style={styles.detailHeader}>
          <Ionicons name="lock-closed" size={16} color="#FFD700" />
          <Text style={[styles.detailLabel, { color: "#FFD700" }]}>Nota Privada (Só você vê)</Text>
        </View>
        <TextInput
          style={[styles.textArea, { borderColor: "rgba(255, 215, 0, 0.3)" }]}
          placeholder="Ex: Aluno sente desconforto no ombro. Acompanhar."
          placeholderTextColor="#555"
          multiline
          textAlignVertical="top"
          value={privateNoteValue}
          onChangeText={(text) => onUpdate("private_note", text)}
        />
      </View>
      )}
    </View>
  );
}
