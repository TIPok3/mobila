import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { useFocusEffect } from '@react-navigation/native';

export default function FavoritesScreen({ session, navigation }) {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('favorites')
        .select(`
          *,
          stands (*)
        `)
        .eq('user_id', session.user.id);

      if (error) throw error;

      setFavorites(data || []);
      console.log('Fetched favorites with stands:', data?.length);
    } catch (error) {
      console.error('Error fetching favorites:', error);
      Alert.alert('Ошибка', 'Не удалось загрузить избранное');
    } finally {
      setLoading(false);
    }
  }, [session]);

  // Загружаем данные при фокусе экрана
  useFocusEffect(
    useCallback(() => {
      console.log('FavoritesScreen focused - refreshing data');
      setLoading(true);
      fetchFavorites();
    }, [fetchFavorites])
  );

  const removeFromFavorites = useCallback(async (favoriteId, standId, standName) => {
    Alert.alert(
      'Удаление из избранного',
      `Убрать стенд "${standName}" из избранного?`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('favorites')
                .delete()
                .eq('id', favoriteId);

              if (error) throw error;

              // Обновляем локальное состояние
              setFavorites(prev => prev.filter(f => f.id !== favoriteId));
              console.log('Removed from favorites:', standId);
            } catch (error) {
              Alert.alert('Ошибка', 'Не удалось удалить из избранного');
              console.error('Remove favorite error:', error);
            }
          },
          style: 'destructive',
        },
      ]
    );
  }, []);

  const renderFavoriteItem = useCallback(({ item }) => (
    <TouchableOpacity 
      style={styles.favoriteCard}
      onPress={() => navigation.navigate('Стенды')}
    >
      <Image 
        source={{ uri: item.stands?.image_url || 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=200' }} 
        style={styles.standImage} 
      />
      
      <View style={styles.standInfo}>
        <Text style={styles.standNumber}>Стенд №{item.stands?.number}</Text>
        <Text style={styles.standCompany}>{item.stands?.company}</Text>
        {item.stands?.location && (
          <Text style={styles.standLocation}>
            <Ionicons name="location-outline" size={14} color="#666" /> {item.stands.location}
          </Text>
        )}
      </View>
      
      <TouchableOpacity 
        style={styles.removeButton}
        onPress={() => removeFromFavorites(item.id, item.stands?.id, item.stands?.company)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="close-circle" size={24} color="#ef4444" />
      </TouchableOpacity>
    </TouchableOpacity>
  ), [navigation, removeFromFavorites]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Избранные стенды</Text>
        <Text style={styles.headerCount}>{favorites.length} шт.</Text>
      </View>
      
      {favorites.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-outline" size={80} color="#ccc" />
          <Text style={styles.emptyText}>В избранном пока пусто</Text>
          <Text style={styles.emptySubtext}>
            Добавляйте понравившиеся стенды в избранное
          </Text>
          <TouchableOpacity 
            style={styles.browseButton}
            onPress={() => navigation.navigate('Стенды')}
          >
            <Text style={styles.browseButtonText}>К списку стендов</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={favorites}
          renderItem={renderFavoriteItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.favoritesList}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  headerCount: {
    fontSize: 16,
    color: '#6366f1',
    fontWeight: '600',
  },
  favoritesList: {
    padding: 10,
  },
  favoriteCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  standImage: {
    width: 70,
    height: 70,
    borderRadius: 10,
    marginRight: 15,
  },
  standInfo: {
    flex: 1,
  },
  standNumber: {
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '600',
    marginBottom: 4,
  },
  standCompany: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  standLocation: {
    fontSize: 13,
    color: '#666',
  },
  removeButton: {
    padding: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 30,
  },
  browseButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  browseButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});