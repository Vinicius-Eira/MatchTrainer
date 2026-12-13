import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, TextInput } from "../../../../../components/ui/text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { formatarNumeroBR } from "../../../../../domain/avaliacao-fisica/calculations";
import { theme } from "../../../../../theme/theme";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../../utils/responsive";
import { styles } from "./styles";
import { OBJETIVOS_AVALIACAO, useAdipometria } from "./use-adipometria";

import { ModalScroll } from "../../../../../components/ui/modal-scroll";
const CampoMedida = ({
  label,
  valor,
  onChangeText,
  placeholder = "0,0",
  unidade,
  keyboardType = "decimal-pad",
  maxLength,
  destaque = false,
}: any) => {
  const [focado, setFocado] = useState(false);

  return (
    <View style={[styles.inputGroup, { flex: 1 }]}>
      <Text style={[styles.inputLabel, (focado || destaque) && styles.inputLabelFocused]} numberOfLines={1}>
        {label}
      </Text>
      <View style={[styles.inputBox, focado && styles.inputBoxFocused]}>
        <TextInput
          style={styles.inputText}
          placeholder={placeholder}
          placeholderTextColor="#4B4B58"
          keyboardType={keyboardType}
          keyboardAppearance="dark"
          cursorColor={theme.colors.primary}
          value={valor}
          onChangeText={onChangeText}
          maxLength={maxLength}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
        />
        {unidade ? <Text style={[styles.inputUnit, focado && styles.inputUnitFocused]}>{unidade}</Text> : null}
      </View>
    </View>
  );
};

export function Adipometria({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const v = useAdipometria(route, navigation);
  const isObrig = (campo: any) => v.dobrasObrigatorias.includes(campo);

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
        <TouchableOpacity style={styles.btnClose} onPress={v.cancelar} activeOpacity={0.75}>
          <Ionicons name="close" size={20} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerKicker}>AVALIAÇÃO FÍSICA 2.0</Text>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
            Adipometria & Perimetria
          </Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: getSafeBottomPadding(insets.bottom, 28) },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <View style={styles.sectionIconBox}>
                  <Ionicons name="person-outline" size={18} color={theme.colors.primary} />
                </View>
                <View>
                  <Text style={styles.sectionTitle}>Dados da Avaliação</Text>
                  <Text style={styles.sectionSub}>Base para Pollock e IMC</Text>
                </View>
              </View>
            </View>

            <View style={styles.segmentedRow}>
              <TouchableOpacity
                style={[styles.segmentedBtn, v.sexo === "masculino" && styles.segmentedBtnActive]}
                onPress={() => v.setSexo("masculino")}
                activeOpacity={0.8}
              >
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.segmentedText, v.sexo === "masculino" && styles.segmentedTextActive]}>
                  Masculino
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentedBtn, v.sexo === "feminino" && styles.segmentedBtnActive]}
                onPress={() => v.setSexo("feminino")}
                activeOpacity={0.8}
              >
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.segmentedText, v.sexo === "feminino" && styles.segmentedTextActive]}>
                  Feminino
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.rowInputs}>
              <CampoMedida
                label="DATA *"
                placeholder="DD/MM/AAAA"
                keyboardType="number-pad"
                maxLength={10}
                valor={v.dataAvaliacao}
                onChangeText={v.setDataAvaliacao}
              />
              <CampoMedida
                label="IDADE *"
                placeholder="Ex: 25"
                unidade="anos"
                keyboardType="number-pad"
                maxLength={3}
                valor={v.idade}
                onChangeText={v.setIdade}
              />
            </View>

            <View style={[styles.rowInputs, { marginBottom: -13 }]}>
              <CampoMedida label="PESO CORPORAL *" unidade="kg" valor={v.peso} onChangeText={v.setPeso} />
              <CampoMedida
                label="ALTURA"
                placeholder="173"
                unidade="cm"
                keyboardType="number-pad"
                maxLength={3}
                valor={v.alturaCm}
                onChangeText={v.setAlturaCm}
              />
            </View>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <View style={styles.sectionIconBox}>
                  <MaterialCommunityIcons name="ruler" size={18} color={theme.colors.primary} />
                </View>
                <View>
                  <Text style={styles.sectionTitle}>Adipometria (Dobras)</Text>
                  <Text style={styles.sectionSub}>Medidas em milímetros (mm)</Text>
                </View>
              </View>
            </View>

            <View style={styles.segmentedRow}>
              <TouchableOpacity
                style={[styles.segmentedBtn, v.protocolo === "pollock_7" && styles.segmentedBtnActive]}
                onPress={() => v.setProtocolo("pollock_7")}
                activeOpacity={0.8}
              >
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.segmentedText, v.protocolo === "pollock_7" && styles.segmentedTextActive]}>
                  Pollock 7 Dobras
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentedBtn, v.protocolo === "pollock_3" && styles.segmentedBtnActive]}
                onPress={() => v.setProtocolo("pollock_3")}
                activeOpacity={0.8}
              >
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.segmentedText, v.protocolo === "pollock_3" && styles.segmentedTextActive]}>
                  Pollock 3 Dobras
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.rowInputs}>
              <CampoMedida
                label={isObrig("peitoral") ? "PEITORAL *" : "PEITORAL"}
                unidade="mm"
                destaque={isObrig("peitoral")}
                valor={v.peitoral}
                onChangeText={v.setPeitoral}
              />
              <CampoMedida
                label={isObrig("axilar_media") ? "AXILAR MÉDIA *" : "AXILAR MÉDIA"}
                unidade="mm"
                destaque={isObrig("axilar_media")}
                valor={v.axilarMedia}
                onChangeText={v.setAxilarMedia}
              />
            </View>

            <View style={styles.rowInputs}>
              <CampoMedida
                label={isObrig("triceps") ? "TRÍCEPS *" : "TRÍCEPS"}
                unidade="mm"
                destaque={isObrig("triceps")}
                valor={v.triceps}
                onChangeText={v.setTriceps}
              />
              <CampoMedida
                label={isObrig("subescapular") ? "SUBESCAPULAR *" : "SUBESCAPULAR"}
                unidade="mm"
                destaque={isObrig("subescapular")}
                valor={v.subescapular}
                onChangeText={v.setSubescapular}
              />
            </View>

            <View style={styles.rowInputs}>
              <CampoMedida
                label={isObrig("abdominal") ? "ABDOMINAL *" : "ABDOMINAL"}
                unidade="mm"
                destaque={isObrig("abdominal")}
                valor={v.abdominal}
                onChangeText={v.setAbdominal}
              />
              <CampoMedida
                label={isObrig("suprailiaca") ? "SUPRAILÍACA *" : "SUPRAILÍACA"}
                unidade="mm"
                destaque={isObrig("suprailiaca")}
                valor={v.suprailiaca}
                onChangeText={v.setSuprailiaca}
              />
            </View>

            <View style={[styles.rowInputs, { marginBottom: -13 }]}>
              <CampoMedida
                label={isObrig("coxa") ? "COXA *" : "COXA"}
                unidade="mm"
                destaque={isObrig("coxa")}
                valor={v.coxa}
                onChangeText={v.setCoxa}
              />
              <CampoMedida
                label="META % GORDURA"
                placeholder="Ex: 15,0"
                unidade="%"
                valor={v.metaGorduraPct}
                onChangeText={v.setMetaGorduraPct}
              />
            </View>
          </View>

          {v.resultadoAdipo ? (
            <View style={[styles.liveCard, !v.resultadoAdipo.valido && styles.liveCardPending]}>
              <View style={styles.liveHeader}>
                <Text style={[styles.liveKicker, !v.resultadoAdipo.valido && { color: theme.colors.primary }]}>
                  {v.resultadoAdipo.valido ? "RESULTADO CALCULADO EM TEMPO REAL" : "AGUARDANDO DOBRAS DO PROTOCOLO"}
                </Text>
                <View style={styles.liveFormulaTag}>
                  <Text style={styles.liveFormulaText}>
                    {v.protocolo === "pollock_7" ? "Pollock 7 + Siri" : "Pollock 3 + Siri"}
                  </Text>
                </View>
              </View>

              {v.resultadoAdipo.valido ? (
                <>
                  <View style={styles.liveGrid}>
                    <View style={styles.liveMetricBox}>
                      <Text style={[styles.liveMetricVal, { color: theme.colors.primary }]}>
                        {formatarNumeroBR(v.resultadoAdipo.percentualGordura)}%
                      </Text>
                      <Text style={styles.liveMetricLbl}>GORDURA</Text>
                    </View>
                    <View style={styles.liveMetricBox}>
                      <Text style={[styles.liveMetricVal, { color: "#00E676" }]}>
                        {formatarNumeroBR(v.resultadoAdipo.massaMagraKg)} kg
                      </Text>
                      <Text style={styles.liveMetricLbl}>MASSA MAGRA</Text>
                    </View>
                    <View style={styles.liveMetricBox}>
                      <Text style={styles.liveMetricVal}>
                        {formatarNumeroBR(v.resultadoAdipo.massaGordaKg)} kg
                      </Text>
                      <Text style={styles.liveMetricLbl}>MASSA GORDA</Text>
                    </View>
                  </View>

                  <View style={styles.liveMetaBanner}>
                    <Text style={styles.liveMetaText}>
                      Soma: {formatarNumeroBR(v.resultadoAdipo.somaDobrasMm)} mm
                      {v.resultadoImc.valor ? `  •  IMC: ${formatarNumeroBR(v.resultadoImc.valor)}` : ""}
                    </Text>
                    {v.resultadoAdipo.pesoPropostoKg ? (
                      <Text style={styles.liveMetaVal}>
                        Alvo: {formatarNumeroBR(v.resultadoAdipo.pesoPropostoKg)} kg
                      </Text>
                    ) : null}
                  </View>
                </>
              ) : (
                <Text style={styles.liveHint}>{v.resultadoAdipo.erro}</Text>
              )}
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.btnTogglePerimetria}
            onPress={() => v.setPerimetriaAberta(!v.perimetriaAberta)}
            activeOpacity={0.82}
          >
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
              <View style={styles.sectionIconBox}>
                <MaterialCommunityIcons name="tape-measure" size={18} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.btnToggleTitle}>Perimetria (Circunferências)</Text>
                <Text style={styles.btnToggleSub}>
                  {v.perimetriaAberta
                    ? "Toque para recolher as medidas em cm"
                    : "Opcional • Pescoço, ombro, braços, cintura, quadril e coxas"}
                </Text>
              </View>
            </View>
            <Ionicons
              name={v.perimetriaAberta ? "chevron-up" : "chevron-down"}
              size={20}
              color={theme.colors.primary}
            />
          </TouchableOpacity>

          {v.perimetriaAberta ? (
            <View style={styles.sectionCard}>
              <View style={styles.rowInputs}>
                <CampoMedida label="PESCOÇO" unidade="cm" valor={v.pescoco} onChangeText={v.setPescoco} />
                <CampoMedida label="OMBROS" unidade="cm" valor={v.ombros} onChangeText={v.setOmbros} />
              </View>
              <View style={styles.rowInputs}>
                <CampoMedida label="TÓRAX" unidade="cm" valor={v.torax} onChangeText={v.setTorax} />
                <CampoMedida label="CINTURA" unidade="cm" valor={v.cintura} onChangeText={v.setCintura} />
              </View>
              <View style={styles.rowInputs}>
                <CampoMedida label="ABDÔMEN" unidade="cm" valor={v.abdomen} onChangeText={v.setAbdomen} />
                <CampoMedida label="QUADRIL" unidade="cm" valor={v.quadril} onChangeText={v.setQuadril} />
              </View>
              <View style={styles.rowInputs}>
                <CampoMedida
                  label="BRAÇO DIR. (RELAX.)"
                  unidade="cm"
                  valor={v.bracoDirRelaxado}
                  onChangeText={v.setBracoDirRelaxado}
                />
                <CampoMedida
                  label="BRAÇO ESQ. (RELAX.)"
                  unidade="cm"
                  valor={v.bracoEsqRelaxado}
                  onChangeText={v.setBracoEsqRelaxado}
                />
              </View>
              <View style={styles.rowInputs}>
                <CampoMedida
                  label="BRAÇO DIR. (CONTR.)"
                  unidade="cm"
                  valor={v.bracoDirContraido}
                  onChangeText={v.setBracoDirContraido}
                />
                <CampoMedida
                  label="BRAÇO ESQ. (CONTR.)"
                  unidade="cm"
                  valor={v.bracoEsqContraido}
                  onChangeText={v.setBracoEsqContraido}
                />
              </View>
              <View style={styles.rowInputs}>
                <CampoMedida
                  label="ANTEBRAÇO DIR."
                  unidade="cm"
                  valor={v.antebracoDir}
                  onChangeText={v.setAntebracoDir}
                />
                <CampoMedida
                  label="ANTEBRAÇO ESQ."
                  unidade="cm"
                  valor={v.antebracoEsq}
                  onChangeText={v.setAntebracoEsq}
                />
              </View>
              <View style={styles.rowInputs}>
                <CampoMedida label="COXA DIR." unidade="cm" valor={v.coxaDir} onChangeText={v.setCoxaDir} />
                <CampoMedida label="COXA ESQ." unidade="cm" valor={v.coxaEsq} onChangeText={v.setCoxaEsq} />
              </View>
              <View style={styles.rowInputs}>
                <CampoMedida
                  label="PANTURRILHA DIR."
                  unidade="cm"
                  valor={v.panturrilhaDir}
                  onChangeText={v.setPanturrilhaDir}
                />
                <CampoMedida
                  label="PANTURRILHA ESQ."
                  unidade="cm"
                  valor={v.panturrilhaEsq}
                  onChangeText={v.setPanturrilhaEsq}
                />
              </View>

              {v.resultadoRcq.valor !== null || v.simetriaBracos.disponivel || v.simetriaCoxas.disponivel ? (
                <View style={styles.simetriaRow}>
                  {v.resultadoRcq.valor !== null ? (
                    <View style={styles.simetriaPill}>
                      <Text style={styles.simetriaLbl}>RCQ ({v.resultadoRcq.classificacao})</Text>
                      <Text style={[styles.simetriaVal, { color: v.resultadoRcq.cor }]}>
                        {formatarNumeroBR(v.resultadoRcq.valor, 2)}
                      </Text>
                    </View>
                  ) : null}
                  {v.simetriaBracos.disponivel ? (
                    <View style={styles.simetriaPill}>
                      <Text style={styles.simetriaLbl}>SIMETRIA BRAÇOS</Text>
                      <Text style={[styles.simetriaVal, { color: v.simetriaBracos.cor }]}>
                        {v.simetriaBracos.label}
                      </Text>
                    </View>
                  ) : null}
                  {v.simetriaCoxas.disponivel ? (
                    <View style={styles.simetriaPill}>
                      <Text style={styles.simetriaLbl}>SIMETRIA COXAS</Text>
                      <Text style={[styles.simetriaVal, { color: v.simetriaCoxas.cor }]}>
                        {v.simetriaCoxas.label}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <View style={styles.sectionIconBox}>
                  <Ionicons name="flag-outline" size={18} color={theme.colors.primary} />
                </View>
                <View>
                  <Text style={styles.sectionTitle}>Objetivo & Notas</Text>
                  <Text style={styles.sectionSub}>Direcionamento da fase atual</Text>
                </View>
              </View>
            </View>

            <View style={styles.chipsWrap}>
              {OBJETIVOS_AVALIACAO.map((obj) => {
                const ativo = v.objetivo === obj;
                return (
                  <TouchableOpacity
                    key={obj}
                    style={[styles.chip, ativo && styles.chipActive]}
                    onPress={() => v.setObjetivo(ativo ? "" : obj)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.chipText, ativo && styles.chipTextActive]}>{obj}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.textAreaBox}>
              <TextInput
                style={styles.textArea}
                placeholder="Observações clínicas, ponto de atenção postural ou meta da próxima reavaliação..."
                placeholderTextColor="#52525B"
                multiline
                keyboardAppearance="dark"
                cursorColor={theme.colors.primary}
                value={v.observacoes}
                onChangeText={v.setObservacoes}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.btnSalvar, v.loading && { opacity: 0.7 }]}
            onPress={v.salvarAvaliacao}
            disabled={v.loading}
            activeOpacity={0.85}
          >
            {v.loading ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={theme.colors.primary} />
                <Text style={styles.btnSalvarText}>Salvar Avaliação Física</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={v.feedback.visivel} transparent animationType="fade" onRequestClose={v.fecharFeedback}>
        <View style={styles.modalOverlay}>
          <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
          <View
            style={[
              styles.modalCard,
              {
                borderColor: v.feedback.tipo === "error" ? "rgba(255,59,48,0.45)" : "rgba(255,215,0,0.42)",
              },
            ]}
          >
            <ModalScroll centered>
              <View
                style={[
                  styles.modalIconRing,
                  v.feedback.tipo === "error"
                    ? { backgroundColor: "rgba(255,59,48,0.12)", borderColor: "rgba(255,59,48,0.45)" }
                    : { backgroundColor: "rgba(255,215,0,0.12)", borderColor: "rgba(255,215,0,0.42)" },
                ]}
              >
                <Ionicons
                  name={v.feedback.tipo === "error" ? "alert-circle-outline" : "warning-outline"}
                  size={32}
                  color={v.feedback.tipo === "error" ? "#FF3B30" : "#FFD700"}
                />
              </View>
              <Text style={[styles.modalKicker, { color: v.feedback.tipo === "error" ? "#FF3B30" : "#FFD700" }]}>
                {v.feedback.tipo === "error" ? "ERRO" : "ATENÇÃO"}
              </Text>
              <Text style={styles.modalTitle}>{v.feedback.titulo}</Text>
              <Text style={styles.modalSubtitle}>{v.feedback.mensagem}</Text>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  v.feedback.tipo === "error"
                    ? { backgroundColor: "rgba(255,59,48,0.12)", borderColor: "#FF3B30" }
                    : { backgroundColor: "rgba(255,215,0,0.12)", borderColor: "#FFD700" },
                ]}
                onPress={v.fecharFeedback}
                activeOpacity={0.85}
              >
                <Text style={[styles.modalBtnText, { color: v.feedback.tipo === "error" ? "#FF3B30" : "#FFD700" }]}>
                  Entendi
                </Text>
              </TouchableOpacity>
            </ModalScroll>
          </View>
        </View>
      </Modal>

      <Modal visible={v.modalSucesso.visivel} transparent animationType="fade" onRequestClose={v.concluirESair}>
        <View style={styles.modalOverlay}>
          <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.modalCard, { borderColor: "rgba(0, 230, 118, 0.45)" }]}>
            <ModalScroll centered>
              <View
                style={[
                  styles.modalIconRing,
                  { backgroundColor: "rgba(0, 230, 118, 0.12)", borderColor: "rgba(0, 230, 118, 0.5)" },
                ]}
              >
                <Ionicons name="checkmark-done" size={32} color="#00E676" />
              </View>
              <Text style={[styles.modalKicker, { color: "#00E676" }]}>{v.modalSucesso.tipoLabel}</Text>
              <Text style={styles.modalTitle}>Avaliação salva!</Text>
              <Text style={styles.modalSubtitle}>
                As medidas e cálculos já foram gravados no histórico de evolução do aluno.
              </Text>

              <View style={[styles.liveGrid, { width: "100%", marginBottom: 20 }]}>
                <View style={styles.liveMetricBox}>
                  <Text style={styles.liveMetricVal}>{v.modalSucesso.peso}</Text>
                  <Text style={styles.liveMetricLbl}>PESO</Text>
                </View>
                <View style={styles.liveMetricBox}>
                  <Text style={[styles.liveMetricVal, { color: theme.colors.primary }]}>{v.modalSucesso.gordura}</Text>
                  <Text style={styles.liveMetricLbl}>GORDURA</Text>
                </View>
                <View style={styles.liveMetricBox}>
                  <Text style={[styles.liveMetricVal, { color: "#00E676" }]}>{v.modalSucesso.massaMagra}</Text>
                  <Text style={styles.liveMetricLbl}>MASSA MAGRA</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: "rgba(0, 230, 118, 0.14)", borderColor: "#00E676" }]}
                onPress={v.concluirESair}
                activeOpacity={0.85}
              >
                <Ionicons name="checkmark-done" size={18} color="#00E676" />
                <Text style={[styles.modalBtnText, { color: "#00E676" }]}>Voltar ao Painel</Text>
              </TouchableOpacity>
            </ModalScroll>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}