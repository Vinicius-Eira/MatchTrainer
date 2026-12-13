import React from "react";
import { StyleSheet, TouchableOpacity, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { Text } from "../../../../../../components/ui/text";
import { theme } from "../../../../../../theme/theme";
import { fontScale, scale } from "../../../../../../utils/responsive";

export type MuscleZoneId =
  | "shoulders"
  | "chest"
  | "arms"
  | "core"
  | "legs"
  | "back"
  | "glutes";

export type BodySide = "front" | "back";

export interface ZoneSummary {
  id: MuscleZoneId;
  label: string;
  side: BodySide;
  trained: boolean;
  volumeKg: number;
  seriesCount: number;
  statusLabel: string;
  statusColor: string;
  intensity: number; 
}

interface MuscleHeatmapSvgProps {
  side: BodySide;
  onChangeSide: (side: BodySide) => void;
  selectedZone: MuscleZoneId | "all";
  onSelectZone: (zone: MuscleZoneId) => void;
  zones: Record<MuscleZoneId, ZoneSummary>;
}

export function MuscleHeatmapSvg({
  side,
  onChangeSide,
  selectedZone,
  onSelectZone,
  zones,
}: MuscleHeatmapSvgProps) {
  const { width: windowWidth } = useWindowDimensions();
  const svgWidth = Math.min(152, Math.max(112, Math.round((windowWidth - scale(16) * 4 - 14) * 0.43)));
  const svgHeight = Math.round((svgWidth * 248) / 156);
  const getFill = (id: MuscleZoneId) => {
    const z = zones[id];
    const isSelected = selectedZone === id;
    if (isSelected) return "url(#gradZoneSelected)";
    if (!z?.trained) return "url(#gradZoneIdle)";
    if (z.statusColor === "#00E676") return "url(#gradZoneStrong)";
    return "url(#gradZoneActive)";
  };

  const getStroke = (id: MuscleZoneId) => {
    const z = zones[id];
    if (selectedZone === id) return "#FFFFFF";
    if (!z?.trained) return "#2A2A38";
    return z.statusColor;
  };

  const getStrokeWidth = (id: MuscleZoneId) => (selectedZone === id ? 2.2 : zones[id]?.trained ? 1.5 : 1.1);

  const sideZones: MuscleZoneId[] =
    side === "front" ? ["shoulders", "chest", "arms", "core", "legs"] : ["back", "arms", "glutes", "legs"];

  return (
    <View style={s.card}>
      <View style={s.topRow}>
        <View style={s.topTitleWrap}>
          <Text style={s.kicker} numberOfLines={1}>
            MAPA DE FORÇA
          </Text>
          <Text style={s.title} numberOfLines={1} adjustsFontSizeToFit>
            Onde você mais evoluiu
          </Text>
        </View>

        <View style={s.sideToggle}>
          <TouchableOpacity
            style={[s.sideBtn, side === "front" && s.sideBtnActive]}
            onPress={() => onChangeSide("front")}
            activeOpacity={0.8}
          >
            <Text style={[s.sideBtnText, side === "front" && s.sideBtnTextActive]} numberOfLines={1}>
              Frente
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.sideBtn, side === "back" && s.sideBtnActive]}
            onPress={() => onChangeSide("back")}
            activeOpacity={0.8}
          >
            <Text style={[s.sideBtnText, side === "back" && s.sideBtnTextActive]} numberOfLines={1}>
              Costas
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={s.hint}>Toque em um músculo no corpo ou nos botões para filtrar seus exercícios</Text>

      <View style={s.stageRow}>
        <View style={[s.svgWrap, { width: svgWidth }]}>
          <Svg width={svgWidth} height={svgHeight} viewBox="0 0 200 320">
            <Defs>
              <LinearGradient id="gradZoneIdle" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#232330" stopOpacity="1" />
                <Stop offset="1" stopColor="#16161F" stopOpacity="1" />
              </LinearGradient>
              <LinearGradient id="gradZoneActive" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FF6B00" stopOpacity="0.82" />
                <Stop offset="1" stopColor="#FF6B00" stopOpacity="0.32" />
              </LinearGradient>
              <LinearGradient id="gradZoneStrong" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#00E676" stopOpacity="0.85" />
                <Stop offset="1" stopColor="#00E676" stopOpacity="0.28" />
              </LinearGradient>
              <LinearGradient id="gradZoneSelected" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FF8A33" stopOpacity="0.98" />
                <Stop offset="1" stopColor="#FF6B00" stopOpacity="0.58" />
              </LinearGradient>
            </Defs>

            <Circle cx="100" cy="25" r="15.5" fill="#1D1D28" stroke="#323244" strokeWidth="1.3" />
            <Path d="M92 41 L108 41 L110 53 L90 53 Z" fill="#1A1A24" stroke="#2D2D3E" strokeWidth="1.1" />

            {side === "front" ? (
              <>
                <Path
                  d="M62 56 Q72 52 80 57 L74 78 L54 76 Q53 62 62 56 Z"
                  fill={getFill("shoulders")}
                  stroke={getStroke("shoulders")}
                  strokeWidth={getStrokeWidth("shoulders")}
                  onPress={() => onSelectZone("shoulders")}
                />
                <Path
                  d="M138 56 Q128 52 120 57 L126 78 L146 76 Q147 62 138 56 Z"
                  fill={getFill("shoulders")}
                  stroke={getStroke("shoulders")}
                  strokeWidth={getStrokeWidth("shoulders")}
                  onPress={() => onSelectZone("shoulders")}
                />

                <Path
                  d="M78 58 Q100 54 122 58 L125 92 Q112 98 100 92 Q88 98 75 92 Z"
                  fill={getFill("chest")}
                  stroke={getStroke("chest")}
                  strokeWidth={getStrokeWidth("chest")}
                  onPress={() => onSelectZone("chest")}
                />

                <Path
                  d="M78 96 Q100 101 122 96 L119 148 Q100 156 81 148 Z"
                  fill={getFill("core")}
                  stroke={getStroke("core")}
                  strokeWidth={getStrokeWidth("core")}
                  onPress={() => onSelectZone("core")}
                />

                <Path
                  d="M54 79 L71 81 L54 146 Q49 156 41 154 Q34 152 37 140 Z"
                  fill={getFill("arms")}
                  stroke={getStroke("arms")}
                  strokeWidth={getStrokeWidth("arms")}
                  onPress={() => onSelectZone("arms")}
                />
                <Path
                  d="M146 79 L129 81 L146 146 Q151 156 159 154 Q166 152 163 140 Z"
                  fill={getFill("arms")}
                  stroke={getStroke("arms")}
                  strokeWidth={getStrokeWidth("arms")}
                  onPress={() => onSelectZone("arms")}
                />

                <Path
                  d="M79 154 L98 158 L95 228 L91 294 Q89 305 81 305 Q73 305 73 292 L70 224 Q69 184 79 154 Z"
                  fill={getFill("legs")}
                  stroke={getStroke("legs")}
                  strokeWidth={getStrokeWidth("legs")}
                  onPress={() => onSelectZone("legs")}
                />
                <Path
                  d="M121 154 L102 158 L105 228 L109 294 Q111 305 119 305 Q127 305 127 292 L130 224 Q131 184 121 154 Z"
                  fill={getFill("legs")}
                  stroke={getStroke("legs")}
                  strokeWidth={getStrokeWidth("legs")}
                  onPress={() => onSelectZone("legs")}
                />
              </>
            ) : (
              <>
                <Path
                  d="M65 56 Q100 50 135 56 L128 112 L119 140 Q100 146 81 140 L72 112 Z"
                  fill={getFill("back")}
                  stroke={getStroke("back")}
                  strokeWidth={getStrokeWidth("back")}
                  onPress={() => onSelectZone("back")}
                />

                <Path
                  d="M60 62 L70 78 L53 146 Q48 156 40 154 Q33 152 36 140 L51 74 Z"
                  fill={getFill("arms")}
                  stroke={getStroke("arms")}
                  strokeWidth={getStrokeWidth("arms")}
                  onPress={() => onSelectZone("arms")}
                />
                <Path
                  d="M140 62 L130 78 L147 146 Q152 156 160 154 Q167 152 164 140 L149 74 Z"
                  fill={getFill("arms")}
                  stroke={getStroke("arms")}
                  strokeWidth={getStrokeWidth("arms")}
                  onPress={() => onSelectZone("arms")}
                />

                <Path
                  d="M78 144 Q100 150 122 144 L126 178 Q112 187 100 179 Q88 187 74 178 Z"
                  fill={getFill("glutes")}
                  stroke={getStroke("glutes")}
                  strokeWidth={getStrokeWidth("glutes")}
                  onPress={() => onSelectZone("glutes")}
                />

                <Path
                  d="M75 182 L98 184 L95 236 L91 294 Q89 305 81 305 Q73 305 73 292 L71 232 Z"
                  fill={getFill("legs")}
                  stroke={getStroke("legs")}
                  strokeWidth={getStrokeWidth("legs")}
                  onPress={() => onSelectZone("legs")}
                />
                <Path
                  d="M125 182 L102 184 L105 236 L109 294 Q111 305 119 305 Q127 305 127 292 L129 232 Z"
                  fill={getFill("legs")}
                  stroke={getStroke("legs")}
                  strokeWidth={getStrokeWidth("legs")}
                  onPress={() => onSelectZone("legs")}
                />
              </>
            )}
          </Svg>
        </View>

        <View style={s.zonesList}>
          {sideZones.map((zoneId) => {
            const z = zones[zoneId];
            const isSelected = selectedZone === zoneId;
            return (
              <TouchableOpacity
                key={zoneId}
                style={[
                  s.zoneChip,
                  isSelected && { borderColor: theme.colors.primary, backgroundColor: "rgba(255,107,0,0.14)" },
                ]}
                onPress={() => onSelectZone(zoneId)}
                activeOpacity={0.8}
              >
                <View style={s.zoneChipTop}>
                  <View
                    style={[
                      s.zoneDot,
                      { backgroundColor: z.trained ? z.statusColor : "#3F3F4E" },
                    ]}
                  />
                  <Text style={[s.zoneName, isSelected && { color: "#FFF" }]} numberOfLines={1}>
                    {z.label}
                  </Text>
                </View>

                <Text style={[s.zoneStatus, { color: z.trained ? z.statusColor : "#71717A" }]} numberOfLines={1} adjustsFontSizeToFit>
                  {z.trained ? `${z.seriesCount} séries • ${z.statusLabel}` : "Sem treino recente"}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={s.legendRow}>
        <View style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: "#00E676" }]} />
          <Text style={s.legendText}>Evoluindo</Text>
        </View>
        <View style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: theme.colors.primary }]} />
          <Text style={s.legendText}>Ativo</Text>
        </View>
        <View style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: "#3F3F4E" }]} />
          <Text style={s.legendText}>Ainda não registrado</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: "#0B0B11",
    borderRadius: 22,
    padding: scale(15),
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.28)",
    marginBottom: 18,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  topTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  kicker: { color: theme.colors.primary, fontSize: 9.5, fontWeight: "900", letterSpacing: 1 },
  title: { color: "#FFFFFF", fontSize: fontScale(15.5), fontWeight: "900", marginTop: 2 },
  hint: { color: "#8E8E93", fontSize: fontScale(11.5), marginBottom: 14 },

  sideToggle: {
    flexDirection: "row",
    backgroundColor: "#14141F",
    borderRadius: 11,
    padding: 3,
    borderWidth: 1,
    borderColor: "#242434",
    flexShrink: 0,
  },
  sideBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  sideBtnActive: { backgroundColor: theme.colors.primary },
  sideBtnText: { color: "#8E8E93", fontSize: fontScale(11), fontWeight: "800" },
  sideBtnTextActive: { color: "#000000", fontWeight: "900" },

  stageRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  svgWrap: {
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  zonesList: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  zoneChip: {
    backgroundColor: "#11111A",
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: "#222232",
    minWidth: 0,
  },
  zoneChipTop: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2, minWidth: 0 },
  zoneDot: { width: 7, height: 7, borderRadius: 3.5, flexShrink: 0 },
  zoneName: { color: "#E4E4E7", fontSize: fontScale(12.5), fontWeight: "900", flex: 1, minWidth: 0 },
  zoneStatus: { fontSize: 10, fontWeight: "800" },

  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: 12,
    rowGap: 6,
    marginTop: 14,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 3.5 },
  legendText: { color: "#8E8E93", fontSize: 10.5, fontWeight: "700" },
});