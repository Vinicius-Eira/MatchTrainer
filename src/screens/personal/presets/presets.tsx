import React, { useState, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../../components/ui/text';
import { Feather, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getSafeBottomPadding, getSafeTopPadding, scale, verticalScale } from '../../../utils/responsive';
import { supabase } from '../../../services/supabase';

export const Presets = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [presets, setPresets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const fetchPresets = async () => {
        setIsLoading(true);
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!active || !session?.user) return;

          const { data, error } = await supabase
            .from('training_programs')
            .select(`
              id, 
              name, 
              objective, 
              created_at,
              workout_days (id)
            `)
            .eq('personal_id', session.user.id)
            .is('student_id', null)
            .order('created_at', { ascending: false });

          if (!active) return;
          if (error) throw error;
          setPresets(Array.isArray(data) ? data : []);
        } catch (error) {
          console.error("Erro ao buscar presets:", error);
        } finally {
          if (active) {
            setIsLoading(false);
          }
        }
      };

      fetchPresets();
      return () => {
        active = false;
      };
    }, [])
  );

  const renderPresetCard = useCallback(({ item }: { item: any }) => {
    const qtdDias = Array.isArray(item?.workout_days) ? item.workout_days.length : 0;
    const parsedDate = item?.created_at ? new Date(item.created_at) : null;
    const dateText = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toLocaleDateString('pt-BR') : '';

    return (
      <TouchableOpacity 
        style={styles.presetCard} 
        activeOpacity={0.7}
        onPress={() => navigation.navigate('WorkoutCreator', { programIdToEdit: item.id, isPresetMode: true })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.iconBg}>
            <MaterialCommunityIcons name="layers-outline" size={24} color="#FF6B00" />
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item?.name || 'Modelo sem nome'}</Text>
            <Text style={styles.cardSubtitle} numberOfLines={1}>{item?.objective || 'Nenhum objetivo definido'}</Text>
          </View>
          <View style={styles.actionArrow}>
            <Feather name="arrow-right" size={18} color="#FF6B00" />
          </View>
        </View>
        
        <View style={styles.cardFooter}>
          <View style={styles.tag}>
            <Ionicons name="calendar-clear-outline" size={14} color="#A0A0A5" />
            <Text style={styles.tagText}>{qtdDias} {qtdDias === 1 ? 'Dia' : 'Dias'} de Treino</Text>
          </View>
          <Text style={styles.dateText}>{dateText}</Text>
        </View>
      </TouchableOpacity>
    );
  }, [navigation]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right']}>
      <View style={styles.container}>
        
        <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backBtn} 
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          >
            <Feather name="chevron-left" size={26} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
              BIBLIOTECA
            </Text>
            <Text style={styles.headerSubtitle}>Modelos e Presets</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#FF6B00" />
            <Text style={{ color: '#555', marginTop: 12, fontSize: scale(13) }}>Carregando biblioteca...</Text>
          </View>
        ) : (
          <FlatList
            data={presets}
            keyExtractor={(item, idx) => String(item?.id || `preset-${idx}`)}
            renderItem={renderPresetCard}
            initialNumToRender={10}
            maxToRenderPerBatch={8}
            windowSize={5}
            removeClippedSubviews={Platform.OS === 'android'}
            contentContainerStyle={[
              styles.listContainer,
              { paddingBottom: getSafeBottomPadding(insets.bottom, 92) },
              presets.length === 0 && styles.emptyListContainer
            ]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <View style={styles.emptyIconGlow}>
                  <MaterialCommunityIcons name="folder-star-multiple-outline" size={56} color="#FF6B00" />
                </View>
                <Text style={styles.emptyTitle}>Seu cofre está vazio</Text>
                <Text style={styles.emptySubtitle}>
                  Crie fichas de treino padronizadas (Ex: Hipertrofia Iniciante) para aplicar rapidamente em qualquer novo aluno.
                </Text>
              </View>
            }
          />
        )}

        <View style={[styles.fabContainer, { bottom: Math.max(insets.bottom, 20) + 12 }]}>
          <TouchableOpacity 
            style={styles.fabNeon} 
            activeOpacity={0.8}
            onPress={() => navigation.navigate('WorkoutCreator', { isPresetMode: true })}
          >
            <Feather name="plus" size={20} color="#FF6B00" />
            <Text style={styles.fabNeonText}>CRIAR MODELO</Text>
          </TouchableOpacity>
        </View>

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#050505' },
  container: { flex: 1 },
  
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: scale(16), 
    paddingBottom: verticalScale(16), 
    borderBottomWidth: 1, 
    borderBottomColor: '#121214' 
  },
  backBtn: { padding: scale(4) },
  headerTitleBox: { flex: 1, alignItems: 'center' },
  headerTitle: { color: '#FFF', fontSize: scale(16), fontWeight: '900', letterSpacing: 1, textAlign: 'center' },
  headerSubtitle: { color: '#888', fontSize: scale(12), marginTop: verticalScale(2), textAlign: 'center' },
  
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContainer: { padding: scale(16), paddingBottom: verticalScale(120) }, 
  emptyListContainer: { flexGrow: 1, justifyContent: 'center' },
  
  presetCard: { backgroundColor: '#0A0A0C', borderRadius: scale(16), padding: scale(16), marginBottom: verticalScale(16), borderWidth: 1, borderColor: '#1A1A20' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: verticalScale(16) },
  iconBg: { width: scale(48), height: scale(48), borderRadius: scale(14), backgroundColor: 'rgba(255, 107, 0, 0.05)', borderWidth: 1, borderColor: 'rgba(255, 107, 0, 0.2)', justifyContent: 'center', alignItems: 'center', marginRight: scale(14) },
  cardInfo: { flex: 1, paddingRight: scale(10) },
  cardTitle: { color: '#FFF', fontSize: scale(16), fontWeight: 'bold', marginBottom: verticalScale(4), letterSpacing: 0.5 },
  cardSubtitle: { color: '#888', fontSize: scale(13) },
  actionArrow: { width: scale(32), height: scale(32), borderRadius: scale(16), backgroundColor: '#121214', justifyContent: 'center', alignItems: 'center' },
  
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#15151A', paddingTop: verticalScale(12) },
  tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#121214', paddingHorizontal: scale(12), paddingVertical: verticalScale(6), borderRadius: scale(8) },
  tagText: { color: '#A0A0A5', fontSize: scale(12), fontWeight: '600', marginLeft: scale(6) },
  dateText: { color: '#555', fontSize: scale(12) },

  emptyState: { alignItems: 'center', paddingHorizontal: scale(30), paddingBottom: verticalScale(60) },
  emptyIconGlow: { width: scale(100), height: scale(100), borderRadius: scale(50), backgroundColor: 'rgba(255, 107, 0, 0.03)', borderWidth: 1, borderColor: 'rgba(255, 107, 0, 0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: verticalScale(20), shadowColor: '#FF6B00', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.2, shadowRadius: 20 },
  emptyTitle: { color: '#FFF', fontSize: scale(20), fontWeight: 'bold', marginBottom: verticalScale(10), textAlign: 'center' },
  emptySubtitle: { color: '#777', fontSize: scale(14), textAlign: 'center', lineHeight: 22 },

  fabContainer: { position: 'absolute', bottom: verticalScale(30), width: '100%', alignItems: 'center', justifyContent: 'center' },
  fabNeon: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: 'rgba(5, 5, 5, 0.6)', 
    borderWidth: 1.5, 
    borderColor: '#FF6B00', 
    borderRadius: scale(30), 
    paddingVertical: verticalScale(16), 
    paddingHorizontal: scale(32),
    shadowColor: '#FF6B00', 
    shadowOffset: { width: 0, height: 0 }, 
    shadowOpacity: 0.6, 
    shadowRadius: 15, 
  },
  fabNeonText: { color: '#FF6B00', fontSize: scale(14), fontWeight: '900', marginLeft: scale(8), letterSpacing: 1 }
});