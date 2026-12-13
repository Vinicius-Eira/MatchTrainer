import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Text } from "../../../../../../components/ui/text";
import { theme } from "../../../../../../theme/theme";
import { styles } from "../styles";
import { infoDoTipo, PerguntaAnamnese } from "../types";

interface QuestionCardProps {
  item: PerguntaAnamnese;
  index: number;
  isActive: boolean;
  drag: () => void;
  onEdit: (item: PerguntaAnamnese) => void;
  onDelete: (item: PerguntaAnamnese) => void;
}

export const QuestionCard = React.memo(function QuestionCard({
  item,
  index,
  isActive,
  drag,
  onEdit,
  onDelete,
}: QuestionCardProps) {
  const tipo = infoDoTipo(item.tipo);

  const iniciarArrasto = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    drag();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => onEdit(item)}
      onLongPress={iniciarArrasto}
      delayLongPress={160}
      style={[styles.questionCard, isActive && styles.questionCardDragging]}
    >
      <View style={styles.questionTopRow}>
        <TouchableOpacity
          style={[styles.dragHandle, isActive && styles.dragHandleActive]}
          onLongPress={iniciarArrasto}
          delayLongPress={60}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="drag"
            size={18}
            color={isActive ? theme.colors.primary : theme.colors.textSecondary}
          />
        </TouchableOpacity>
        <View style={styles.questionIndex}>
          <Text style={styles.questionIndexText}>{index + 1}</Text>
        </View>
        <View style={styles.questionTypePill}>
          <MaterialCommunityIcons name={tipo.icone} size={12} color={theme.colors.primary} />
          <Text style={styles.questionTypeText}>{tipo.label}</Text>
        </View>
        {item.obrigatorio ? <Text style={styles.requiredTag}>Obrigatória</Text> : null}
      </View>

      <Text style={styles.questionText}>{item.pergunta}</Text>

      {item.tipo === "multipla" && Array.isArray(item.opcoes) && item.opcoes.length > 0 ? (
        <View style={styles.optionsPreviewRow}>
          {item.opcoes.map((op, idx) => (
            <View key={`${op}-${idx}`} style={styles.optionPill}>
              <Text style={styles.optionPillText}>{op}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.cardDragLabel}
          onLongPress={iniciarArrasto}
          delayLongPress={60}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="gesture-swipe-vertical" size={14} color={theme.colors.textMuted} />
          <Text style={styles.cardDragLabelText}>Segure e arraste para mover</Text>
        </TouchableOpacity>

        <View style={styles.actionGroup}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => onEdit(item)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            activeOpacity={0.8}
          >
            <Feather name="edit-2" size={15} color={theme.colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnDanger]}
            onPress={() => onDelete(item)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            activeOpacity={0.8}
          >
            <Feather name="trash-2" size={15} color={theme.colors.danger} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
});
