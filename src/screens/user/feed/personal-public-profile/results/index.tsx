import React, { useState } from "react";
import { Image, ScrollView, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Text } from "../../../../../components/ui/text";
import { CategoriaPublicacao, PublicacaoVitrine } from "../use-personal-public-profile";
import { ResultViewerModal } from "./result-viewer-modal";
import { styles } from "./styles";

interface ResultsProps {
    publicacoes: PublicacaoVitrine[];
    isOwner: boolean;
    onPublicarNovo?: () => void;
    onSelectPublicacao?: (pub: PublicacaoVitrine) => void;
}

const FILTROS: { id: CategoriaPublicacao; label: string }[] = [
    { id: "todos", label: "Todos" },
    { id: "resultado", label: "Resultados" },
    { id: "treino", label: "Treinos" },
    { id: "certificado", label: "Certificados" },
    { id: "espaco", label: "Espaço" },
];

export function Results({ publicacoes, isOwner, onPublicarNovo, onSelectPublicacao }: ResultsProps) {
    const { width } = useWindowDimensions();
    const tileSize = Math.floor((width - 6) / 3);
    const [filtro, setFiltro] = useState<CategoriaPublicacao>("todos");
    const [pubSelecionada, setPubSelecionada] = useState<PublicacaoVitrine | null>(null);

    const handleAbrirPublicacao = (pub: PublicacaoVitrine) => {
        if (onSelectPublicacao) {
            onSelectPublicacao(pub);
            return;
        }
        setPubSelecionada(pub);
    };

    const listaFiltrada =
        filtro === "todos" ? publicacoes : publicacoes.filter((item) => item.categoria === filtro);

    return (
        <View style={styles.wrapper}>
            {publicacoes.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtrosScroll}>
                    {FILTROS.map((f) => {
                        const ativo = filtro === f.id;
                        return (
                            <TouchableOpacity
                                key={f.id}
                                style={[styles.filtroChip, ativo && styles.filtroChipAtivo]}
                                onPress={() => setFiltro(f.id)}
                                activeOpacity={0.8}
                            >
                                <Text style={[styles.filtroChipText, ativo && styles.filtroChipTextAtivo]}>{f.label}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            )}

            {listaFiltrada.length === 0 ? (
                <View style={styles.emptyBox}>
                    <View style={styles.emptyIconRing}>
                        <Ionicons name="images-outline" size={26} color="#FF6B00" />
                    </View>
                    <Text style={styles.emptyTitle}>
                        {publicacoes.length === 0 ? "Vitrine de Resultados" : "Nenhuma foto nesta categoria"}
                    </Text>
                    <Text style={styles.emptyDesc}>
                        {isOwner
                            ? "Publique fotos de antes e depois, treinos ou certificações para multiplicar a conversão do seu perfil."
                            : "Este treinador ainda não publicou registros nesta categoria."}
                    </Text>
                    {isOwner && onPublicarNovo && (
                        <TouchableOpacity style={styles.btnPublicarEmpty} onPress={onPublicarNovo} activeOpacity={0.85}>
                            <Ionicons name="add-circle-outline" size={16} color="#FF6B00" />
                            <Text style={styles.btnPublicarEmptyText}>Adicionar foto / resultado</Text>
                        </TouchableOpacity>
                    )}
                </View>
            ) : (
                <View style={styles.grid}>
                    {listaFiltrada.map((pub) => (
                        <TouchableOpacity
                            key={pub.id}
                            style={[styles.tile, { width: tileSize, height: Math.round(tileSize * 1.18) }]}
                            onPress={() => handleAbrirPublicacao(pub)}
                            activeOpacity={0.88}
                        >
                            <Image source={{ uri: pub.imagem_url }} style={styles.tileImage} resizeMode="cover" />
                            {pub.fixado && (
                                <View style={styles.tilePinBadge}>
                                    <Ionicons name="pin" size={11} color="#FF6B00" />
                                </View>
                            )}
                            {pub.metrica_destaque ? (
                                <LinearGradient colors={["transparent", "rgba(0,0,0,0.88)"]} style={styles.tileMetricGradient}>
                                    <Text style={styles.tileMetricText} numberOfLines={1}>
                                        {pub.metrica_destaque}
                                    </Text>
                                </LinearGradient>
                            ) : null}
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {!onSelectPublicacao ? (
                <ResultViewerModal publicacao={pubSelecionada} onClose={() => setPubSelecionada(null)} />
            ) : null}
        </View>
    );
}