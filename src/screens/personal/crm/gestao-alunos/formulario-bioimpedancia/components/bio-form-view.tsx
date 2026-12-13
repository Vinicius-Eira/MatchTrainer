import React, { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../../../../../../components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../../../../components/ui/botao";
import { NivelConfiancaCampo } from "../../../../../../domain/avaliacao-fisica/types";
import { theme } from "../../../../../../theme/theme";
import { styles } from "../styles";

const getBadgeConfianca = (nivel?: NivelConfiancaCampo) => {
  if (!nivel || nivel === "ausente") return null;
  if (nivel === "alta") {
    return { label: "IA", cor: "#00E676", bg: "rgba(0,230,118,0.12)", border: "rgba(0,230,118,0.4)" };
  }
  return { label: "Revisar", cor: "#FFD700", bg: "rgba(255,215,0,0.12)", border: "rgba(255,215,0,0.42)" };
};

const InputBio = ({
  label,
  valor,
  onChangeText,
  placeholder,
  unidade,
  flex = 1,
  keyboardType = "decimal-pad",
  confianca,
  maxLength,
}: any) => {
  const [focado, setFocado] = useState(false);
  const badge = getBadgeConfianca(confianca);

  return (
    <View style={[styles.inputGroup, { flex }]}>
      <View style={styles.inputLabelRow}>
        <Text style={[styles.inputLabel, focado && styles.inputLabelFocused]} numberOfLines={1}>
          {label}
        </Text>
        {badge ? (
          <View style={[styles.confPill, { backgroundColor: badge.bg, borderColor: badge.border }]}>
            <Text style={[styles.confPillText, { color: badge.cor }]}>{badge.label}</Text>
          </View>
        ) : null}
      </View>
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

export function BioFormView({ v }: { v: any }) {
  const conf = v.revisaoIA.ativa ? v.revisaoIA.confiancaCampos : {};
  const [mostrarSecundarios, setMostrarSecundarios] = useState(false);

  const qtdSecundariosPreenchidos = [
    v.aguaCorporal,
    v.visceral,
    v.tmb,
    v.gordBracoEsq,
    v.gordBracoDir,
    v.gordTronco,
    v.gordPernaEsq,
    v.gordPernaDir,
    v.massaBracoEsq,
    v.massaBracoDir,
    v.massaTronco,
    v.massaPernaEsq,
    v.massaPernaDir,
  ].filter((x) => Boolean(x && String(x).trim().length > 0)).length;

  return (
    <View>
      {v.revisaoIA.ativa ? (
        <View style={styles.reviewCard}>
          <View style={styles.reviewTopRow}>
            <View style={styles.reviewBadge}>
              <Ionicons name="checkmark-circle" size={14} color="#00E676" />
              <Text style={styles.reviewBadgeText}>
                IA • {v.revisaoIA.confiancaGeral}% CONFIANÇA
              </Text>
            </View>
            {v.revisaoIA.fabricante ? (
              <Text style={styles.reviewMetaText}>{v.revisaoIA.fabricante}</Text>
            ) : null}
          </View>

          <Text style={styles.reviewHelper}>
            Revise os indicadores principais abaixo antes de salvar. Campos em branco não foram identificados no laudo.
          </Text>

          {v.revisaoIA.avisos.length > 0 ? (
            <View style={styles.reviewWarningBox}>
              {v.revisaoIA.avisos.map((aviso: string, i: number) => (
                <Text key={i} style={styles.reviewWarningText}>
                  • {aviso}
                </Text>
              ))}
            </View>
          ) : null}

          <View style={styles.reviewActionsRow}>
            <TouchableOpacity style={styles.btnReviewSecondary} onPress={v.abrirDocumentoOriginal} activeOpacity={0.8}>
              <Ionicons name="eye-outline" size={15} color="#E4E4E7" />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.btnReviewSecondaryText}>Ver Original</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnReviewSecondary} onPress={v.limparRevisaoIA} activeOpacity={0.8}>
              <Ionicons name="trash-outline" size={15} color="#FF6B00" />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.btnReviewSecondaryText, { color: "#FF6B00" }]}>Desvincular</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIconBox}>
            <Ionicons name="pie-chart" size={18} color={theme.colors.primary} />
          </View>
          <Text style={styles.sectionTitle}>Indicadores Principais</Text>
        </View>

        <View style={styles.rowInputs}>
          <InputBio
            label="DATA DO EXAME *"
            placeholder="DD/MM/AAAA"
            keyboardType="number-pad"
            maxLength={10}
            valor={v.dataAvaliacao}
            onChangeText={v.setDataAvaliacao}
          />
          <InputBio
            label="PESO TOTAL *"
            placeholder="0,0"
            unidade="kg"
            valor={v.peso}
            onChangeText={v.setPeso}
            confianca={conf.peso}
          />
        </View>

        <View style={styles.rowInputs}>
          <InputBio
            label="GORDURA *"
            placeholder="0,0"
            unidade="%"
            valor={v.gorduraPercentual}
            onChangeText={v.setGorduraPercentual}
            confianca={conf.percentual_gordura}
          />
          <InputBio
            label="MASSA MUSCULAR (MME)"
            placeholder="0,0"
            unidade="kg"
            valor={v.massaMuscular}
            onChangeText={v.setMassaMuscular}
            confianca={conf.massa_muscular_esqueletica}
          />
        </View>

        <View style={[styles.rowInputs, { marginBottom: -12 }]}>
          <InputBio
            label="MASSA MAGRA (MLG)"
            placeholder="0,0"
            unidade="kg"
            valor={v.massaMagra}
            onChangeText={v.setMassaMagra}
            confianca={conf.massa_magra}
          />
          <InputBio
            label="MASSA GORDURA"
            placeholder="0,0"
            unidade="kg"
            valor={v.massaGordura}
            onChangeText={v.setMassaGordura}
            confianca={conf.massa_de_gordura}
          />
        </View>
      </View>

      <TouchableOpacity
        style={styles.secondaryToggleCard}
        onPress={() => setMostrarSecundarios((prev) => !prev)}
        activeOpacity={0.82}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.secondaryToggleTitle}>Parâmetros Secundários e Segmentar</Text>
          <Text style={styles.secondaryToggleSub}>
            {qtdSecundariosPreenchidos > 0
              ? `${qtdSecundariosPreenchidos} campos preenchidos (Água, Visceral, TMB e Segmentar)`
              : "Opcional: Água, Gordura Visceral, TMB e Análise Segmentar"}
          </Text>
        </View>
        <Ionicons
          name={mostrarSecundarios ? "chevron-up" : "chevron-down"}
          size={19}
          color={theme.colors.primary}
        />
      </TouchableOpacity>

      {mostrarSecundarios ? (
        <View style={styles.sectionCard}>
          <View style={styles.rowInputs}>
            <InputBio label="ÁGUA CORPORAL" placeholder="0,0" unidade="L" valor={v.aguaCorporal} onChangeText={v.setAguaCorporal} confianca={conf.agua_corporal} />
            <InputBio label="GORD. VISCERAL" placeholder="0" unidade="lvl" valor={v.visceral} onChangeText={v.setVisceral} confianca={conf.gordura_visceral} />
          </View>
          <View style={styles.rowInputs}>
            <InputBio label="TAXA METABÓLICA BASAL" placeholder="Ex: 1634" unidade="kcal" valor={v.tmb} onChangeText={v.setTmb} confianca={conf.taxa_metabolica_basal} />
          </View>

          <Text style={styles.subDividerLabel}>SEGMENTAR: GORDURA (KG)</Text>
          <View style={styles.rowInputs}>
            <InputBio label="BRAÇO ESQ." placeholder="0,0" unidade="kg" valor={v.gordBracoEsq} onChangeText={v.setGordBracoEsq} confianca={conf.segmentar_gordura} />
            <InputBio label="BRAÇO DIR." placeholder="0,0" unidade="kg" valor={v.gordBracoDir} onChangeText={v.setGordBracoDir} confianca={conf.segmentar_gordura} />
          </View>
          <View style={styles.rowInputs}>
            <InputBio label="TRONCO" placeholder="0,0" unidade="kg" valor={v.gordTronco} onChangeText={v.setGordTronco} confianca={conf.segmentar_gordura} />
          </View>
          <View style={styles.rowInputs}>
            <InputBio label="PERNA ESQ." placeholder="0,0" unidade="kg" valor={v.gordPernaEsq} onChangeText={v.setGordPernaEsq} confianca={conf.segmentar_gordura} />
            <InputBio label="PERNA DIR." placeholder="0,0" unidade="kg" valor={v.gordPernaDir} onChangeText={v.setGordPernaDir} confianca={conf.segmentar_gordura} />
          </View>

          <Text style={styles.subDividerLabel}>SEGMENTAR: MASSA MAGRA (KG)</Text>
          <View style={styles.rowInputs}>
            <InputBio label="BRAÇO ESQ." placeholder="0,0" unidade="kg" valor={v.massaBracoEsq} onChangeText={v.setMassaBracoEsq} confianca={conf.segmentar_massa} />
            <InputBio label="BRAÇO DIR." placeholder="0,0" unidade="kg" valor={v.massaBracoDir} onChangeText={v.setMassaBracoDir} confianca={conf.segmentar_massa} />
          </View>
          <View style={styles.rowInputs}>
            <InputBio label="TRONCO" placeholder="0,0" unidade="kg" valor={v.massaTronco} onChangeText={v.setMassaTronco} confianca={conf.segmentar_massa} />
          </View>
          <View style={[styles.rowInputs, { marginBottom: -12 }]}>
            <InputBio label="PERNA ESQ." placeholder="0,0" unidade="kg" valor={v.massaPernaEsq} onChangeText={v.setMassaPernaEsq} confianca={conf.segmentar_massa} />
            <InputBio label="PERNA DIR." placeholder="0,0" unidade="kg" valor={v.massaPernaDir} onChangeText={v.setMassaPernaDir} confianca={conf.segmentar_massa} />
          </View>
        </View>
      ) : null}

      <Botao
        title={v.revisaoIA.ativa ? "Confirmar e Salvar Avaliação" : "Salvar Bioimpedância"}
        variant="primary"
        size="lg"
        loading={v.loading}
        disabled={v.analisandoIA}
        onPress={v.salvarAvaliacao}
        iconLeft={<Ionicons name="checkmark-circle-outline" size={20} color={theme.colors.primary} />}
        style={{ marginTop: 8, marginBottom: 16 }}
      />
    </View>
  );
}
