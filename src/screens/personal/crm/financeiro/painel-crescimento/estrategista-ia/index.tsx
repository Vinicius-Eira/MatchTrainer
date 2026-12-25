import React, { useCallback, useState } from "react";
import { ActivityIndicator, Modal, ScrollView, Share, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "../../../../../../components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { AICreditsBar } from "../../../../../../components/ai/ai-credits-bar";
import { FeedbackModal } from "../../../../../../components/ui/feedback-modal";
import { useEntitlements } from "../../../../../../contexts/entitlements-context";
import { supabase } from "../../../../../../services/supabase";
import { usePlanAccent } from "../../../../../../theme/plan-accent";
import { getAiCreditFeedback, parseAiCreditError } from "../../../../../../utils/ai-credits";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../../../utils/responsive";
import { styles } from "./styles";

interface ModalEstrategistaIAProps {
    visible: boolean;
    onClose: () => void;
}

export function ModalEstrategistaIA({ visible, onClose }: ModalEstrategistaIAProps) {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation<any>();
    const { refreshEntitlements } = useEntitlements();
    const accent = usePlanAccent();
    const [loading, setLoading] = useState(false);
    const [erro, setErro] = useState(false);
    const [plano, setPlano] = useState<any | null>(null);
    const [origemIA, setOrigemIA] = useState<"gemini" | "fallback" | null>(null);
    const [copiadoIdx, setCopiadoIdx] = useState<number | null>(null);
    const [creditFeedback, setCreditFeedback] = useState(false);
    const [creditMsg, setCreditMsg] = useState({ title: "", message: "", confirmText: "" });
    const [erroFeedback, setErroFeedback] = useState<{ visible: boolean; message: string }>({
        visible: false,
        message: "",
    });

    const gerarPlano = useCallback(async () => {
        setLoading(true);
        setErro(false);
        try {
            const { data, error } = await supabase.functions.invoke("consultor-business-ia", {
                body: {},
            });

            let parsedBody: any = data;
            if (!parsedBody && error?.context && typeof error.context.json === "function") {
                try { parsedBody = await error.context.json(); } catch {}
            }
            const creditErr = parseAiCreditError(parsedBody, error?.context?.status);
            if (creditErr) {
                refreshEntitlements().catch(() => {});
                const fb = getAiCreditFeedback(creditErr);
                setCreditMsg(fb);
                onClose();
                setTimeout(() => setCreditFeedback(true), 150);
                return;
            }

            if (error) throw error;
            if (!data?.plano) throw new Error("Resposta vazia da IA.");
            setPlano(data.plano);
            setOrigemIA(data.origem === "gemini" ? "gemini" : "fallback");
            refreshEntitlements().catch(() => {});
        } catch (err: any) {
            setErro(true);
            setErroFeedback({
                visible: true,
                message: err?.message || "Não foi possível gerar seu plano agora. Tente novamente.",
            });
        } finally {
            setLoading(false);
        }
    }, [refreshEntitlements, onClose]);

    const handleModalShow = () => {
        if (!plano && !loading) {
            gerarPlano();
        }
    };

    const copiarScript = async (mensagem: string, idx: number) => {
        await Clipboard.setStringAsync(mensagem);
        setCopiadoIdx(idx);
        setTimeout(() => setCopiadoIdx(null), 2200);
    };

    const compartilharScript = async (mensagem: string) => {
        try {
            await Share.share({ message: mensagem });
        } catch { }
    };

    return (
        <>
        <Modal visible={visible} animationType="slide" onShow={handleModalShow} onRequestClose={onClose}>
            <SafeAreaView style={styles.overlay} edges={["left", "right"]}>
                <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
                    <View style={styles.headerTextos}>
                        <Text
                            style={[
                                styles.headerSub,
                                { color: accent.isElite ? accent.primaryStrong : accent.primary },
                            ]}
                            numberOfLines={1}
                        >
                            CONSULTOR MATCH BUSINESS
                        </Text>
                        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.headerTitle}>
                            Plano Estratégico da Semana
                        </Text>
                    </View>
                    <TouchableOpacity style={styles.btnFechar} onPress={onClose} activeOpacity={0.75} hitSlop={8}>
                        <Ionicons name="close" size={20} color="#FFF" />
                    </TouchableOpacity>
                </View>

                {loading || (!plano && !erro) ? (
                    <View style={styles.loadingBox}>
                        <ActivityIndicator size="large" color={accent.primary} />
                        <Text style={styles.loadingTitle}>Analisando seu Negócio...</Text>
                        <Text style={styles.loadingSub}>
                            Cruzando seu MRR, funil de vendas, convites e força da marca para montar suas 3 missões e scripts prontos.
                        </Text>
                    </View>
                ) : plano ? (
                    <ScrollView
                        contentContainerStyle={[
                            styles.scrollContent,
                            { paddingBottom: getSafeBottomPadding(insets.bottom, 32) },
                        ]}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={[styles.diagCard, { borderColor: accent.border }]}>
                            <LinearGradient colors={[accent.soft, "transparent"]} style={StyleSheet.absoluteFill} />
                            <Text
                                style={[
                                    styles.diagBadgeText,
                                    { color: accent.isElite ? accent.primaryStrong : accent.primary },
                                ]}
                            >
                                {origemIA === "gemini" ? "DIAGNÓSTICO AO VIVO" : "DIAGNÓSTICO ESTRATÉGICO"}
                            </Text>
                            <Text style={styles.diagTitle}>{plano.diagnostico?.titulo}</Text>
                            <Text style={styles.diagResumo}>{plano.diagnostico?.resumo}</Text>

                            {plano.diagnostico?.foco_semana && (
                                <View style={[styles.focoBox, { backgroundColor: accent.soft, borderColor: accent.border }]}>
                                    <Ionicons name="flag" size={16} color={accent.primary} />
                                    <Text style={[styles.focoText, accent.isElite && { color: "#DDD6FE" }]}>
                                        Foco: {plano.diagnostico.foco_semana}
                                    </Text>
                                </View>
                            )}
                        </View>

                        <Text style={styles.sectionLabel}>3 Missões Práticas da Semana</Text>
                        {(plano.missoes || []).map((m: any, idx: number) => (
                            <View
                                key={idx}
                                style={[styles.missaoCard, accent.isElite && { borderColor: accent.border }]}
                            >
                                <View
                                    style={[
                                        styles.missaoNum,
                                        { backgroundColor: accent.soft, borderColor: accent.primary },
                                    ]}
                                >
                                    <Text style={[styles.missaoNumText, { color: accent.primary }]}>{idx + 1}</Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.missaoTitle}>{m.titulo}</Text>
                                    <Text style={styles.missaoDesc}>{m.descricao}</Text>
                                    {m.impacto ? (
                                        <View style={styles.missaoImpactoPill}>
                                            <Text style={styles.missaoImpactoText}>{m.impacto}</Text>
                                        </View>
                                    ) : null}
                                </View>
                            </View>
                        ))}

                        <Text style={[styles.sectionLabel, { marginTop: 10 }]}>Scripts Prontos para WhatsApp</Text>
                        {(plano.scripts || []).map((s: any, idx: number) => {
                            const copiado = copiadoIdx === idx;
                            return (
                                <View
                                    key={idx}
                                    style={[styles.scriptCard, accent.isElite && { borderColor: accent.border }]}
                                >
                                    <View style={styles.scriptHeader}>
                                        <Text style={styles.scriptTitle} numberOfLines={2}>{s.titulo}</Text>
                                        <View
                                            style={[
                                                styles.scriptCanalPill,
                                                { backgroundColor: accent.soft, borderColor: accent.border },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.scriptCanal,
                                                    { color: accent.isElite ? accent.primaryStrong : accent.primary },
                                                ]}
                                                numberOfLines={1}
                                            >
                                                {s.canal}
                                            </Text>
                                        </View>
                                    </View>
                                    <View style={[styles.scriptMsgBox, { borderLeftColor: accent.primary }]}>
                                        <Text style={styles.scriptMsg}>{s.mensagem}</Text>
                                    </View>
                                    <View style={styles.scriptActions}>
                                        <TouchableOpacity
                                            style={styles.btnCopiar}
                                            onPress={() => copiarScript(s.mensagem, idx)}
                                            activeOpacity={0.8}
                                        >
                                            <Ionicons
                                                name={copiado ? "checkmark-circle" : "copy-outline"}
                                                size={15}
                                                color={copiado ? "#00E676" : "#FFF"}
                                            />
                                            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.btnCopiarText, copiado && { color: "#00E676" }]}>
                                                {copiado ? "Copiado!" : "Copiar"}
                                            </Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[
                                                styles.btnEnviar,
                                                { backgroundColor: accent.soft, borderColor: accent.primary },
                                            ]}
                                            onPress={() => compartilharScript(s.mensagem)}
                                            activeOpacity={0.8}
                                        >
                                            <Ionicons name="share-social-outline" size={15} color={accent.primary} />
                                            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.btnEnviarText, { color: accent.primary }]}>Enviar</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            );
                        })}

                        <View style={{ marginTop: 12 }}>
                            <AICreditsBar cost={1} />
                        </View>

                        <TouchableOpacity
                            style={[styles.btnRegerar, { backgroundColor: accent.soft, borderColor: accent.primary }]}
                            onPress={gerarPlano}
                            activeOpacity={0.85}
                        >
                            <Ionicons name="refresh" size={16} color={accent.primary} />
                            <Text
                                style={[styles.btnRegerarText, { color: accent.primary }]}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.82}
                            >
                                Atualizar Análise com IA
                            </Text>
                        </TouchableOpacity>
                    </ScrollView>
                ) : (
                    <View style={styles.loadingBox}>
                        <TouchableOpacity
                            style={[styles.btnRegerar, { backgroundColor: accent.soft, borderColor: accent.primary }]}
                            onPress={gerarPlano}
                        >
                            <Text style={[styles.btnRegerarText, { color: accent.primary }]}>
                                Tentar Gerar Novamente
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}
            </SafeAreaView>
        </Modal>

        <FeedbackModal
            visible={creditFeedback}
            variant="warning"
            kicker="CRÉDITOS DE IA"
            title={creditMsg.title}
            message={creditMsg.message}
            confirmText={creditMsg.confirmText}
            cancelText="Fechar"
            onConfirm={() => {
                setCreditFeedback(false);
                navigation.navigate("PlanosScreen", { foco: "planos", origem: "estrategista_ia" });
            }}
            onCancel={() => setCreditFeedback(false)}
        />

        <FeedbackModal
            visible={erroFeedback.visible}
            variant="danger"
            title="Erro na Análise"
            message={erroFeedback.message}
            confirmText="Entendi"
            onConfirm={() => setErroFeedback({ visible: false, message: "" })}
        />
        </>
    );
}