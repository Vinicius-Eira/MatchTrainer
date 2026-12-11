import React from "react";
import { Modal, ScrollView, TouchableOpacity, View } from "react-native";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Text } from "../../../../../components/ui/text";
import { styles } from "../styles";
import type { MappedProgramHistory } from "../use-workout-list";

interface HistoricoProgramasModalProps {
  visible: boolean;
  programasAnteriores: MappedProgramHistory[];
  expandedProgHistId: string | null;
  onToggleExpand: (id: string) => void;
  onClose: () => void;
  onSelectProgram: (prog: MappedProgramHistory) => void;
  onOpenWorkout: (treinoId: string) => void;
}

export function HistoricoProgramasModal({
  visible,
  programasAnteriores,
  expandedProgHistId,
  onToggleExpand,
  onClose,
  onSelectProgram,
  onOpenWorkout,
}: HistoricoProgramasModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <View style={styles.modalTagBadge}>
                <Ionicons name="archive-outline" size={12} color="#FF6B00" style={{ marginRight: 5 }} />
                <Text style={styles.modalTagText}>HISTÓRICO DE FICHAS</Text>
              </View>
              <Text style={styles.modalTitle}>Treinos Anteriores</Text>
              <Text style={styles.modalSubtitle}>Consulte ou refaça treinos de programas anteriores</Text>
            </View>

            <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color="#FFF" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalScrollContent}>
            {programasAnteriores.map((prog) => {
              const isExpanded = expandedProgHistId === prog.id;

              return (
                <View key={prog.id} style={[styles.progCard, isExpanded && styles.progCardExpanded]}>
                  <TouchableOpacity
                    style={styles.progHeader}
                    activeOpacity={0.8}
                    onPress={() => onToggleExpand(prog.id)}
                  >
                    <View style={styles.progIconCircle}>
                      <MaterialCommunityIcons name="clipboard-text-clock-outline" size={22} color="#FF6B00" />
                    </View>

                    <View style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
                      <Text style={styles.progTitle} numberOfLines={1}>
                        {prog.nome}
                      </Text>
                      <Text style={styles.progObjective} numberOfLines={1}>
                        {prog.objetivo}
                      </Text>
                      <View style={styles.progMetaRow}>
                        <Text style={styles.progMetaText}>Criado em {prog.criado_em_formatado}</Text>
                        <View style={styles.metaDot} />
                        <Text style={[styles.progMetaText, { color: "#00E676", fontWeight: "800" }]}>
                          {prog.treinos_concluidos}/{prog.total_treinos} feitos
                        </Text>
                      </View>
                    </View>

                    <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={20} color="#FF6B00" />
                  </TouchableOpacity>

                  {isExpanded ? (
                    <View style={styles.progBody}>
                      <TouchableOpacity
                        style={styles.btnLoadFullProgram}
                        onPress={() => onSelectProgram(prog)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="albums-outline" size={15} color="#FF6B00" style={{ marginRight: 6 }} />
                        <Text style={styles.btnLoadFullProgramText} numberOfLines={1} adjustsFontSizeToFit>
                          ABRIR FICHA NA TELA PRINCIPAL
                        </Text>
                      </TouchableOpacity>

                      {prog.semanas.map((sem) => (
                        <View key={sem.id} style={styles.weekBlock}>
                          <View style={styles.weekHeaderRow}>
                            <View style={{ flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0 }}>
                              <Ionicons name="calendar-outline" size={14} color="#FF6B00" style={{ marginRight: 6 }} />
                              <Text style={[styles.weekTitle, { flexShrink: 1 }]} numberOfLines={1}>
                                {sem.nome}
                              </Text>
                            </View>
                            <Text style={[styles.weekDateText, { flexShrink: 0 }]} numberOfLines={1}>
                              {sem.date_range_formatted}
                            </Text>
                          </View>

                          {sem.dias.map((dia) => (
                            <View key={dia.id} style={styles.dayRowCard}>
                              <View style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
                                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4, minWidth: 0 }}>
                                  <Text style={[styles.dayNameText, { flexShrink: 1 }]} numberOfLines={1}>
                                    {dia.nome}
                                  </Text>
                                  {dia.is_completed ? (
                                    <View style={styles.doneMiniBadge}>
                                      <Ionicons name="checkmark-done" size={11} color="#00E676" />
                                      <Text style={styles.doneMiniBadgeText}>FEITO</Text>
                                    </View>
                                  ) : null}
                                </View>
                                <Text style={styles.daySubInfo} numberOfLines={2}>
                                  {dia.dia_semana} • {dia.qtd_exercicios} exercícios • {dia.duracao_estimada}
                                </Text>
                              </View>

                              <TouchableOpacity
                                style={styles.btnOpenDay}
                                onPress={() => onOpenWorkout(dia.id)}
                                activeOpacity={0.8}
                              >
                                <Text style={styles.btnOpenDayText}>Ver Treino</Text>
                                <Feather name="arrow-right" size={14} color="#FF6B00" style={{ marginLeft: 4 }} />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
