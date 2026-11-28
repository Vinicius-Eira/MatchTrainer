import React, { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import {
  calcularDeltaIndicador,
  calcularSimetriaBilateral,
  formatarNumeroBR,
  parseNumeroBr,
} from "../../domain/avaliacaoFisica/calculations";
import { AnaliseSegmentar } from "../../domain/avaliacaoFisica/types";
import { theme } from "../../theme/theme";

type ZonaSegmentar = "tronco" | "braco_dir" | "braco_esq" | "perna_dir" | "perna_esq";

interface CorpoAnatomicoSvgProps {
  segmentarAtual: AnaliseSegmentar;
  segmentarAnterior?: AnaliseSegmentar | null;
  tipoSegmentar: "gordura" | "massa";
  onChangeTipo: (tipo: "gordura" | "massa") => void;
  modo?: "personal" | "aluno";
}

const LABELS_ZONA: Record<ZonaSegmentar, string> = {
  tronco: "Tronco",
  braco_dir: "Braço Direito",
  braco_esq: "Braço Esquerdo",
  perna_dir: "Perna Direita",
  perna_esq: "Perna Esquerda",
};

export function CorpoAnatomicoSvg({
  segmentarAtual,
  segmentarAnterior,
  tipoSegmentar,
  onChangeTipo,
  modo = "personal",
}: CorpoAnatomicoSvgProps) {
  const [zonaAtiva, setZonaAtiva] = useState<ZonaSegmentar>("tronco");

  const prefixo = tipoSegmentar === "gordura" ? "gord" : "massa";
  const corTema = tipoSegmentar === "massa" ? "#00E676" : theme.colors.primary;
  const regraDelta = tipoSegmentar === "gordura" ? "menor_melhor" : "maior_melhor";

  const valores = useMemo(() => {
    const ler = (seg: AnaliseSegmentar | null | undefined, parte: ZonaSegmentar) =>
      parseNumeroBr((seg as any)?.[`${prefixo}_${parte}`]);

    return {
      braco_dir: { atual: ler(segmentarAtual, "braco_dir"), anterior: ler(segmentarAnterior, "braco_dir") },
      braco_esq: { atual: ler(segmentarAtual, "braco_esq"), anterior: ler(segmentarAnterior, "braco_esq") },
      tronco: { atual: ler(segmentarAtual, "tronco"), anterior: ler(segmentarAnterior, "tronco") },
      perna_dir: { atual: ler(segmentarAtual, "perna_dir"), anterior: ler(segmentarAnterior, "perna_dir") },
      perna_esq: { atual: ler(segmentarAtual, "perna_esq"), anterior: ler(segmentarAnterior, "perna_esq") },
    };
  }, [segmentarAtual, segmentarAnterior, prefixo]);

  const temAlgumDadoSegmentar = useMemo(() => {
    const campos = [
      segmentarAtual.gord_braco_dir,
      segmentarAtual.gord_braco_esq,
      segmentarAtual.gord_tronco,
      segmentarAtual.gord_perna_dir,
      segmentarAtual.gord_perna_esq,
      segmentarAtual.massa_braco_dir,
      segmentarAtual.massa_braco_esq,
      segmentarAtual.massa_tronco,
      segmentarAtual.massa_perna_dir,
      segmentarAtual.massa_perna_esq,
    ];
    return campos.some((v) => parseNumeroBr(v) !== null);
  }, [segmentarAtual]);

  const simetriaBracos = useMemo(
    () => calcularSimetriaBilateral(valores.braco_esq.atual, valores.braco_dir.atual),
    [valores.braco_esq.atual, valores.braco_dir.atual]
  );

  const simetriaPernas = useMemo(
    () => calcularSimetriaBilateral(valores.perna_esq.atual, valores.perna_dir.atual),
    [valores.perna_esq.atual, valores.perna_dir.atual]
  );

  const dadoAtivo = valores[zonaAtiva];
  const deltaAtivo = calcularDeltaIndicador(dadoAtivo.atual, dadoAtivo.anterior, " kg", regraDelta, 2);

  const fillZona = (z: ZonaSegmentar) => {
    if (zonaAtiva === z) return tipoSegmentar === "massa" ? "url(#gradMassaAtivo)" : "url(#gradGordAtivo)";
    return valores[z].atual !== null ? "url(#gradCorpoBase)" : "#13131A";
  };

  const strokeZona = (z: ZonaSegmentar) => {
    if (zonaAtiva === z) return corTema;
    return valores[z].atual !== null ? "rgba(255,255,255,0.16)" : "#232330";
  };

  const renderCardLateral = (zona: ZonaSegmentar, tituloCurto: string, alinharDir = false) => {
    const ativo = zonaAtiva === zona;
    const val = valores[zona].atual;

    return (
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => setZonaAtiva(zona)}
        style={[
          s.sideCard,
          alinharDir && { alignItems: "flex-end" },
          ativo && { borderColor: corTema, backgroundColor: `${corTema}14` },
        ]}
      >
        <View style={[s.sideCardHeader, alinharDir && { flexDirection: "row-reverse" }]}>
          <View style={[s.sideDot, { backgroundColor: ativo ? corTema : "#3F3F4E" }]} />
          <Text style={[s.sideLbl, ativo && { color: corTema }]} numberOfLines={1}>
            {tituloCurto}
          </Text>
        </View>
        <Text style={s.sideVal} numberOfLines={1} adjustsFontSizeToFit>
          {formatarNumeroBR(val, 2)}
          <Text style={s.sideUnit}> kg</Text>
        </Text>
      </TouchableOpacity>
    );
  };

  const renderBarraSimetria = (titulo: string, esq: number | null, dir: number | null, sim: any) => {
    if (!sim.disponivel || esq === null || dir === null) return null;
    const max = Math.max(esq, dir, 0.1);
    const pctDir = Math.max(12, Math.round((dir / max) * 100));
    const pctEsq = Math.max(12, Math.round((esq / max) * 100));

    return (
      <View style={s.simBox}>
        <View style={s.simTop}>
          <Text style={s.simTitle}>{titulo}</Text>
          <View style={[s.simPill, { backgroundColor: `${sim.cor}1A`, borderColor: `${sim.cor}55` }]}>
            <Text style={[s.simPillText, { color: sim.cor }]}>{sim.label}</Text>
          </View>
        </View>

        <View style={s.simBarsRow}>
          <View style={s.simSide}>
            <View style={s.simSideHeader}>
              <Text style={s.simSideLbl}>DIR</Text>
              <Text style={s.simSideVal}>{formatarNumeroBR(dir, 2)} kg</Text>
            </View>
            <View style={s.simTrack}>
              <View style={[s.simFill, { width: `${pctDir}%`, backgroundColor: corTema }]} />
            </View>
          </View>

          <View style={s.simSide}>
            <View style={s.simSideHeader}>
              <Text style={s.simSideLbl}>ESQ</Text>
              <Text style={s.simSideVal}>{formatarNumeroBR(esq, 2)} kg</Text>
            </View>
            <View style={s.simTrack}>
              <View style={[s.simFill, { width: `${pctEsq}%`, backgroundColor: corTema }]} />
            </View>
          </View>
        </View>
      </View>
    );
  };

  if (!temAlgumDadoSegmentar) {
    return (
      <View style={s.emptyBox}>
        <Ionicons name="body-outline" size={28} color="#52525B" />
        <Text style={s.emptyTitle}>Análise segmentar não disponível</Text>
        <Text style={s.emptySub}>
          Esta avaliação não contém dados segmentares por membro. Eles aparecem automaticamente em exames de
          Bioimpedância segmentar.
        </Text>
      </View>
    );
  }

  return (
    <View style={s.wrapper}>
      <View style={s.switchRow}>
        <TouchableOpacity
          style={[s.switchBtn, tipoSegmentar === "massa" && s.switchBtnMassa]}
          onPress={() => onChangeTipo("massa")}
          activeOpacity={0.8}
        >
          <Text style={[s.switchText, tipoSegmentar === "massa" && { color: "#00E676" }]}>MASSA MAGRA</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.switchBtn, tipoSegmentar === "gordura" && s.switchBtnGord]}
          onPress={() => onChangeTipo("gordura")}
          activeOpacity={0.8}
        >
          <Text style={[s.switchText, tipoSegmentar === "gordura" && { color: theme.colors.primary }]}>GORDURA</Text>
        </TouchableOpacity>
      </View>

      <View style={s.stageCard}>
        <Text style={s.stageHint}>Toque no corpo ou nas medidas para destacar a região</Text>

        {/* PALCO 3 COLUNAS: ZERO SOBREPOSIÇÃO SOBRE O CORPO */}
        <View style={s.stageGrid}>
          <View style={s.sideColumn}>
            {renderCardLateral("braco_dir", "BRAÇO DIR.", false)}
            {renderCardLateral("perna_dir", "PERNA DIR.", false)}
          </View>

          <View style={s.centerBodyWrap}>
            <Svg width={144} height={232} viewBox="0 0 200 320">
              <Defs>
                <LinearGradient id="gradCorpoBase" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#262634" stopOpacity="1" />
                  <Stop offset="1" stopColor="#171720" stopOpacity="1" />
                </LinearGradient>
                <LinearGradient id="gradGordAtivo" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#FF6B00" stopOpacity="0.92" />
                  <Stop offset="1" stopColor="#FF6B00" stopOpacity="0.32" />
                </LinearGradient>
                <LinearGradient id="gradMassaAtivo" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#00E676" stopOpacity="0.88" />
                  <Stop offset="1" stopColor="#00E676" stopOpacity="0.28" />
                </LinearGradient>
              </Defs>

              {/* Cabeça e Pescoço */}
              <Circle cx="100" cy="26" r="16" fill="url(#gradCorpoBase)" stroke="#323244" strokeWidth="1.4" />
              <Path d="M92 43 Q100 47 108 43 L110 56 L90 56 Z" fill="#1C1C26" stroke="#2D2D3E" strokeWidth="1.1" />

              {/* Tronco atlético (ombros largos, cintura afunilada) */}
              <Path
                d="M66 60 Q100 52 134 60 Q136 82 128 108 L124 147 Q100 157 76 147 L72 108 Q64 82 66 60 Z"
                fill={fillZona("tronco")}
                stroke={strokeZona("tronco")}
                strokeWidth={zonaAtiva === "tronco" ? 2.2 : 1.3}
                onPress={() => setZonaAtiva("tronco")}
              />
              {/* Linhas anatômicas sutis do peitoral/centro */}
              <Path
                d="M78 84 Q88 90 98 84 M102 84 Q112 90 122 84 M100 88 L100 132"
                stroke={zonaAtiva === "tronco" ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.08)"}
                strokeWidth="1.2"
                fill="none"
                pointerEvents="none"
              />

              {/* Braço Direito */}
              <Path
                d="M61 63 Q48 66 44 82 L33 136 Q30 152 38 156 Q46 158 50 144 L61 98 Q64 80 61 63 Z"
                fill={fillZona("braco_dir")}
                stroke={strokeZona("braco_dir")}
                strokeWidth={zonaAtiva === "braco_dir" ? 2.2 : 1.3}
                onPress={() => setZonaAtiva("braco_dir")}
              />

              {/* Braço Esquerdo */}
              <Path
                d="M139 63 Q152 66 156 82 L167 136 Q170 152 162 156 Q154 158 150 144 L139 98 Q136 80 139 63 Z"
                fill={fillZona("braco_esq")}
                stroke={strokeZona("braco_esq")}
                strokeWidth={zonaAtiva === "braco_esq" ? 2.2 : 1.3}
                onPress={() => setZonaAtiva("braco_esq")}
              />

              {/* Perna Direita */}
              <Path
                d="M76 154 L97 157 L95 224 L91 294 Q90 306 81 306 Q72 306 72 293 L69 224 Q68 184 76 154 Z"
                fill={fillZona("perna_dir")}
                stroke={strokeZona("perna_dir")}
                strokeWidth={zonaAtiva === "perna_dir" ? 2.2 : 1.3}
                onPress={() => setZonaAtiva("perna_dir")}
              />

              {/* Perna Esquerda */}
              <Path
                d="M124 154 L103 157 L105 224 L109 294 Q110 306 119 306 Q128 306 128 293 L131 224 Q132 184 124 154 Z"
                fill={fillZona("perna_esq")}
                stroke={strokeZona("perna_esq")}
                strokeWidth={zonaAtiva === "perna_esq" ? 2.2 : 1.3}
                onPress={() => setZonaAtiva("perna_esq")}
              />
            </Svg>
          </View>

          <View style={s.sideColumn}>
            {renderCardLateral("braco_esq", "BRAÇO ESQ.", true)}
            {renderCardLateral("perna_esq", "PERNA ESQ.", true)}
          </View>
        </View>

        {/* TRONCO EM PILL DEDICADO (LIMPO, SEM SOBREPOR O CORPO) */}
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => setZonaAtiva("tronco")}
          style={[
            s.troncoPill,
            zonaAtiva === "tronco" && { borderColor: corTema, backgroundColor: `${corTema}14` },
          ]}
        >
          <View style={s.troncoLeft}>
            <View style={[s.sideDot, { backgroundColor: zonaAtiva === "tronco" ? corTema : "#3F3F4E" }]} />
            <Text style={[s.troncoLbl, zonaAtiva === "tronco" && { color: corTema }]}>TRONCO (CORE)</Text>
          </View>
          <Text style={s.troncoVal}>
            {formatarNumeroBR(valores.tronco.atual, 2)}
            <Text style={s.sideUnit}> kg</Text>
          </Text>
        </TouchableOpacity>

        {/* INSPECTOR DA REGIÃO SELECIONADA */}
        <View style={[s.inspectorBox, { borderColor: `${corTema}55` }]}>
          <View style={s.inspectorLeft}>
            <Text style={[s.inspectorKicker, { color: corTema }]}>
              {tipoSegmentar === "massa" ? "MASSA MAGRA SEGMENTAR" : "GORDURA SEGMENTAR"}
            </Text>
            <Text style={s.inspectorRegion}>{LABELS_ZONA[zonaAtiva]}</Text>
          </View>

          <View style={s.inspectorRight}>
            <Text style={s.inspectorValue}>
              {formatarNumeroBR(dadoAtivo.atual, 2)}
              <Text style={s.inspectorUnit}> kg</Text>
            </Text>
            {deltaAtivo.disponivel && deltaAtivo.texto ? (
              <Text style={[s.inspectorDelta, { color: deltaAtivo.cor }]}>
                {deltaAtivo.texto} vs anterior
              </Text>
            ) : (
              <Text style={s.inspectorNoDelta}>Sem comparação anterior</Text>
            )}
          </View>
        </View>
      </View>

      {/* BARRAS DE SIMETRIA BILATERAL */}
      {(simetriaBracos.disponivel || simetriaPernas.disponivel) && (
        <View style={s.simSection}>
          <Text style={s.simSectionTitle}>
            {modo === "personal" ? "Simetria Bilateral (Esq × Dir)" : "Equilíbrio entre Lados"}
          </Text>
          {renderBarraSimetria("Braços", valores.braco_esq.atual, valores.braco_dir.atual, simetriaBracos)}
          {renderBarraSimetria("Pernas", valores.perna_esq.atual, valores.perna_dir.atual, simetriaPernas)}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  switchRow: {
    flexDirection: "row",
    backgroundColor: "#0E0E14",
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#1F1F2B",
    gap: 6,
  },
  switchBtn: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 9 },
  switchBtnMassa: { backgroundColor: "rgba(0, 230, 118, 0.12)", borderWidth: 1, borderColor: "rgba(0, 230, 118, 0.45)" },
  switchBtnGord: { backgroundColor: "rgba(255, 107, 0, 0.12)", borderWidth: 1, borderColor: "rgba(255, 107, 0, 0.45)" },
  switchText: { color: "#71717A", fontSize: 11, fontWeight: "900", letterSpacing: 0.5 },

  stageCard: {
    backgroundColor: "#0A0A0F",
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.25)",
  },
  stageHint: { color: "#71717A", fontSize: 11, fontWeight: "700", textAlign: "center", marginBottom: 12 },

  stageGrid: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sideColumn: {
    flex: 1,
    height: 196,
    justifyContent: "space-between",
  },
  centerBodyWrap: {
    width: 144,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 4,
  },
  sideCard: {
    backgroundColor: "#111119",
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#232332",
  },
  sideCardHeader: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 3 },
  sideDot: { width: 6, height: 6, borderRadius: 3 },
  sideLbl: { color: "#8E8E93", fontSize: 8.5, fontWeight: "900", letterSpacing: 0.4 },
  sideVal: { color: "#FFF", fontSize: 14.5, fontWeight: "900" },
  sideUnit: { color: "#71717A", fontSize: 10.5, fontWeight: "700" },

  troncoPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#111119",
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: "#232332",
    marginBottom: 12,
  },
  troncoLeft: { flexDirection: "row", alignItems: "center", gap: 7 },
  troncoLbl: { color: "#A1A1AA", fontSize: 10.5, fontWeight: "900", letterSpacing: 0.6 },
  troncoVal: { color: "#FFF", fontSize: 16, fontWeight: "900" },

  inspectorBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#11111A",
    borderRadius: 15,
    padding: 13,
    borderWidth: 1,
  },
  inspectorLeft: { flex: 1, paddingRight: 10 },
  inspectorKicker: { fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  inspectorRegion: { color: "#FFF", fontSize: 16, fontWeight: "900", marginTop: 2 },
  inspectorRight: { alignItems: "flex-end" },
  inspectorValue: { color: "#FFF", fontSize: 19, fontWeight: "900" },
  inspectorUnit: { color: "#8E8E93", fontSize: 12, fontWeight: "700" },
  inspectorDelta: { fontSize: 10.5, fontWeight: "800", marginTop: 2 },
  inspectorNoDelta: { color: "#71717A", fontSize: 10, fontWeight: "600", marginTop: 2 },

  simSection: { marginTop: 14, gap: 10 },
  simSectionTitle: { color: "#A1A1AA", fontSize: 11, fontWeight: "900", letterSpacing: 0.6, textTransform: "uppercase" },
  simBox: {
    backgroundColor: "#0C0C12",
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: "#1F1F2B",
  },
  simTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  simTitle: { color: "#FFF", fontSize: 13, fontWeight: "800" },
  simPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7, borderWidth: 1 },
  simPillText: { fontSize: 10, fontWeight: "900" },
  simBarsRow: { flexDirection: "row", gap: 12 },
  simSide: { flex: 1 },
  simSideHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 5 },
  simSideLbl: { color: "#71717A", fontSize: 10, fontWeight: "800" },
  simSideVal: { color: "#E4E4E7", fontSize: 11, fontWeight: "800" },
  simTrack: { height: 6, backgroundColor: "#1A1A24", borderRadius: 3, overflow: "hidden" },
  simFill: { height: "100%", borderRadius: 3 },

  emptyBox: {
    backgroundColor: "#0C0C12",
    borderRadius: 18,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#1E1E2A",
    marginBottom: 16,
  },
  emptyTitle: { color: "#D4D4D8", fontSize: 13.5, fontWeight: "800", marginTop: 8 },
  emptySub: { color: "#71717A", fontSize: 11.5, textAlign: "center", lineHeight: 17, marginTop: 4 },
});