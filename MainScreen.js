import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { useFocusEffect } from '@react-navigation/native';
import StandDetailModal from './StandDetailModal';

// ✅ Ссылки на фотографии, загруженные в Supabase Storage
const imageUrls = {
  '101': 'https://joamqwmmlkekhtjruhya.supabase.co/storage/v1/object/public/stands-images/101.jfif',
  '102': 'https://joamqwmmlkekhtjruhya.supabase.co/storage/v1/object/public/stands-images/102.jfif',
  '103': 'https://joamqwmmlkekhtjruhya.supabase.co/storage/v1/object/public/stands-images/103.jfif',
  '104': 'https://joamqwmmlkekhtjruhya.supabase.co/storage/v1/object/public/stands-images/104.jfif',
  '105': 'https://joamqwmmlkekhtjruhya.supabase.co/storage/v1/object/public/stands-images/105.jfif',
  '106': 'https://joamqwmmlkekhtjruhya.supabase.co/storage/v1/object/public/stands-images/106.jfif',
  '107': 'https://joamqwmmlkekhtjruhya.supabase.co/storage/v1/object/public/stands-images/107.jfif',
  '108': 'https://joamqwmmlkekhtjruhya.supabase.co/storage/v1/object/public/stands-images/108.jfif',
  '109': 'https://ваш-проект.supabase.co/storage/v1/object/public/stands-images/109.jpg',
  '110': 'https://joamqwmmlkekhtjruhya.supabase.co/storage/v1/object/public/stands-images/110.jfif',
};

// ✅ Запасное изображение (если для номера нет фото)
const defaultImageUrl = 'https://ваш-проект.supabase.co/storage/v1/object/public/stands-images/default.jpg';

export default function MainScreen({ session, navigation }) {
  const [stands, setStands] = useState([]);
  const [filteredStands, setFilteredStands] = useState([]);
  const [profile, setProfile] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedPriceRange, setSelectedPriceRange] = useState('');
  const [showOnlyDiscounted, setShowOnlyDiscounted] = useState(false);
  const [locations, setLocations] = useState([]);
  
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedStand, setSelectedStand] = useState(null);

  // Для отслеживания ошибок загрузки изображений
  const [imageErrors, setImageErrors] = useState({});

  const isAdminOrManager = useCallback(() => {
    return profile?.role === 'admin' || profile?.role === 'manager';
  }, [profile]);

  const canUseFavorites = useCallback(() => {
    return profile?.role !== 'guest';
  }, [profile]);

  const formatPrice = useCallback((price) => {
    if (!price) return null;
    return new Intl.NumberFormat('ru-RU').format(price) + ' ₽';
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          const { data: newProfile, error: insertError } = await supabase
            .from('profiles')
            .insert([
              { 
                id: session.user.id, 
                email: session.user.email,
                fio: session.user.email?.split('@')[0] || 'Пользователь',
                role: 'user'
              }
            ])
            .select()
            .single();
            
          if (insertError) throw insertError;
          return newProfile;
        } else {
          throw error;
        }
      } else {
        return data;
      }
    } catch (error) {
      console.error('Error fetching profile:', error.message);
      return null;
    }
  }, [session]);

  const fetchStands = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('stands')
        .select('*')
        .order('number', { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось загрузить стенды');
      console.error(error);
      return [];
    }
  }, []);

  const fetchFavorites = useCallback(async () => {
    if (!profile || profile?.role === 'guest') {
      return [];
    }
    
    try {
      const { data, error } = await supabase
        .from('favorites')
        .select('stand_id')
        .eq('user_id', session.user.id);

      if (error) throw error;
      return data.map(f => f.stand_id);
    } catch (error) {
      console.error('Error fetching favorites:', error);
      return [];
    }
  }, [session, profile]);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setImageErrors({}); // сбрасываем ошибки
    
    const profileData = await fetchProfile();
    setProfile(profileData);
    
    const standsData = await fetchStands();
    setStands(standsData);
    setFilteredStands(standsData);
    
    if (profileData && (profileData.role === 'admin' || profileData.role === 'manager')) {
      const uniqueLocations = [...new Set(standsData.map(item => item.location).filter(Boolean))];
      setLocations(uniqueLocations);
    }
    
    setLoading(false);
  }, [fetchProfile, fetchStands]);

  useEffect(() => {
    const loadFavoritesData = async () => {
      if (profile && profile.role !== 'guest') {
        const favoritesData = await fetchFavorites();
        setFavorites(favoritesData);
      }
    };
    
    if (profile) {
      loadFavoritesData();
    }
  }, [profile, fetchFavorites]);

  useEffect(() => {
    if (session) {
      loadInitialData();
    }
  }, [session, loadInitialData]);

  useFocusEffect(
    useCallback(() => {
      if (session) {
        loadInitialData();
      }
    }, [session, loadInitialData])
  );

  useEffect(() => {
    if (!stands.length) return;
    
    if (!isAdminOrManager()) {
      setFilteredStands(stands);
      return;
    }
    
    let result = [...stands];
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(item => 
        item.company.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query)) ||
        item.number.toString().includes(query)
      );
    }
    
    if (selectedLocation) {
      result = result.filter(item => item.location === selectedLocation);
    }
    
    if (selectedPriceRange) {
      const [min, max] = selectedPriceRange.split('-').map(Number);
      result = result.filter(item => {
        const price = item.discount_price || item.price;
        return price >= min && price <= max;
      });
    }
    
    if (showOnlyDiscounted) {
      result = result.filter(item => item.discount_price && item.discount_price < item.price);
    }
    
    setFilteredStands(result);
  }, [stands, searchQuery, selectedLocation, selectedPriceRange, showOnlyDiscounted, isAdminOrManager]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  }, [loadInitialData]);

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Выход',
      'Вы уверены, что хотите выйти?',
      [
        { text: 'Отмена', style: 'cancel' },
        { 
          text: 'Выйти', 
          onPress: async () => {
            await supabase.auth.signOut();
          },
          style: 'destructive',
        },
      ]
    );
  }, []);

  const toggleFavorite = useCallback(async (stand) => {
    if (!canUseFavorites()) {
      Alert.alert('Внимание', 'Гости не могут добавлять стенды в избранное');
      return;
    }
    
    try {
      const isFavorite = favorites.includes(stand.id);
      
      if (isFavorite) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', session.user.id)
          .eq('stand_id', stand.id);

        if (error) throw error;
        
        setFavorites(prev => prev.filter(id => id !== stand.id));
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert([
            { user_id: session.user.id, stand_id: stand.id }
          ]);

        if (error) throw error;
        
        setFavorites(prev => [...prev, stand.id]);
      }
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось обновить избранное');
      console.error(error);
    }
  }, [favorites, session, canUseFavorites]);

  const handleStandPress = useCallback((stand) => {
    setSelectedStand(stand);
    setModalVisible(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setSelectedStand(null);
  }, []);

  const handleEdit = useCallback((stand) => {
    setModalVisible(false);
    navigation.navigate('EditStand', { stand });
  }, [navigation]);

  const handleDelete = useCallback(async (standId) => {
    Alert.alert(
      'Удаление стенда',
      'Вы уверены, что хотите удалить этот стенд?',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('stands')
                .delete()
                .eq('id', standId);

              if (error) throw error;
              
              setStands(prev => prev.filter(s => s.id !== standId));
              setFavorites(prev => prev.filter(id => id !== standId));
              setModalVisible(false);
              Alert.alert('Успешно', 'Стенд удален');
            } catch (error) {
              Alert.alert('Ошибка', 'Не удалось удалить стенд');
              console.error(error);
            }
          },
          style: 'destructive',
        },
      ]
    );
  }, []);

  const handleAdd = useCallback(() => {
    navigation.navigate('AddStand');
  }, [navigation]);

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedLocation('');
    setSelectedPriceRange('');
    setShowOnlyDiscounted(false);
    setFilterModalVisible(false);
  }, []);

  const handleImageError = useCallback((standId) => {
    setImageErrors(prev => ({ ...prev, [standId]: true }));
  }, []);

  const renderStand = useCallback(({ item }) => {
    const isFavorite = favorites.includes(item.id);
    const hasDiscount = item.discount_price && item.discount_price < item.price;
    const hasImageError = imageErrors[item.id];

    // Определяем URL картинки
    let imageUrl;
    if (hasImageError) {
      imageUrl = defaultImageUrl;
    } else {
      const standNumberStr = item.number.toString();
      imageUrl = imageUrls[standNumberStr] || item.image_url || defaultImageUrl;
    }

    return (
      <TouchableOpacity 
        style={styles.standCard}
        onPress={() => handleStandPress(item)}
        activeOpacity={0.7}
      >
        <Image 
          source={{ uri: imageUrl }}
          style={styles.standImage}
          resizeMode="cover"
          onError={() => handleImageError(item.id)}
        />
        
        <View style={styles.standInfo}>
          <View style={styles.standHeader}>
            <Text style={styles.standNumber}>Стенд №{item.number}</Text>
            
            {canUseFavorites() && (
              <TouchableOpacity 
                onPress={(e) => {
                  e.stopPropagation();
                  toggleFavorite(item);
                }}
                style={styles.favoriteButton}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons 
                  name={isFavorite ? 'heart' : 'heart-outline'} 
                  size={26} 
                  color={isFavorite ? '#ef4444' : '#999'} 
                />
              </TouchableOpacity>
            )}
          </View>
          
          <Text style={styles.standCompany}>{item.company}</Text>
          
          {item.description ? (
            <Text style={styles.standDescription} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
          
          {item.price ? (
            <View style={styles.priceContainer}>
              <View style={styles.priceWrapper}>
                {hasDiscount ? (
                  <>
                    <Text style={styles.oldPrice}>{formatPrice(item.price)}</Text>
                    <Text style={styles.discountPrice}>{formatPrice(item.discount_price)}</Text>
                  </>
                ) : (
                  <Text style={styles.regularPrice}>{formatPrice(item.price)}</Text>
                )}
              </View>
              
              {hasDiscount && item.discount_percent && (
                <View style={styles.discountBadge}>
                  <Text style={styles.discountBadgeText}>-{item.discount_percent}%</Text>
                </View>
              )}
            </View>
          ) : null}

          {item.location && (
            <View style={styles.locationContainer}>
              <Ionicons name="location-outline" size={14} color="#999" />
              <Text style={styles.locationText} numberOfLines={1}>
                {item.location}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }, [favorites, toggleFavorite, handleStandPress, formatPrice, canUseFavorites, imageErrors, handleImageError]);

  const FilterModal = () => (
    <Modal
      visible={filterModalVisible}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setFilterModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.filterModalContent}>
          <View style={styles.filterModalHeader}>
            <Text style={styles.filterModalTitle}>Фильтры</Text>
            <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.filterModalBody}>
            <Text style={styles.filterSectionTitle}>Местоположение</Text>
            <TouchableOpacity 
              style={[styles.filterOption, !selectedLocation && styles.filterOptionActive]}
              onPress={() => setSelectedLocation('')}
            >
              <Text style={styles.filterOptionText}>Все</Text>
            </TouchableOpacity>
            {locations.map(location => (
              <TouchableOpacity 
                key={location}
                style={[styles.filterOption, selectedLocation === location && styles.filterOptionActive]}
                onPress={() => setSelectedLocation(location)}
              >
                <Text style={styles.filterOptionText}>{location}</Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.filterSectionTitle}>Ценовой диапазон</Text>
            {['0-500', '500-1000', '1000-2000', '2000-5000'].map(range => (
              <TouchableOpacity 
                key={range}
                style={[styles.filterOption, selectedPriceRange === range && styles.filterOptionActive]}
                onPress={() => setSelectedPriceRange(range)}
              >
                <Text style={styles.filterOptionText}>{range.replace('-', ' - ')} ₽</Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity 
              style={[styles.filterOption, showOnlyDiscounted && styles.filterOptionActive]}
              onPress={() => setShowOnlyDiscounted(!showOnlyDiscounted)}
            >
              <Text style={styles.filterOptionText}>Только со скидкой</Text>
            </TouchableOpacity>
          </ScrollView>

          <View style={styles.filterModalFooter}>
            <TouchableOpacity style={styles.resetButton} onPress={resetFilters}>
              <Text style={styles.resetButtonText}>Сбросить</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.applyButton} 
              onPress={() => setFilterModalVisible(false)}
            >
              <Text style={styles.applyButtonText}>Применить</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  if (loading && !stands.length) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.userName}>{profile?.fio || 'Пользователь'}</Text>
          <Text style={styles.userRole}>
            {profile?.role === 'guest' && '👤 Гость'}
            {profile?.role === 'user' && '👤 Посетитель'}
            {profile?.role === 'manager' && '👤 Организатор'}
            {profile?.role === 'admin' && '👤 Администратор'}
          </Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={24} color="#ef4444" />
        </TouchableOpacity>
      </View>

      {isAdminOrManager() && (
        <>
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <Ionicons name="search-outline" size={20} color="#999" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Поиск по компании или описанию"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#999"
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={20} color="#999" />
                </TouchableOpacity>
              ) : null}
            </View>
            
            <TouchableOpacity 
              style={[styles.filterButton, (selectedLocation || selectedPriceRange || showOnlyDiscounted) && styles.filterButtonActive]} 
              onPress={() => setFilterModalVisible(true)}
            >
              <Ionicons name="options-outline" size={24} color="#6366f1" />
              {(selectedLocation || selectedPriceRange || showOnlyDiscounted) && (
                <View style={styles.filterBadge} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.resultsInfo}>
            <Text style={styles.resultsText}>
              Найдено стендов: {filteredStands.length}
            </Text>
            {(selectedLocation || selectedPriceRange || showOnlyDiscounted || searchQuery) && (
              <TouchableOpacity onPress={resetFilters}>
                <Text style={styles.clearFiltersText}>Сбросить фильтры</Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      )}

      <FlatList
        data={filteredStands}
        renderItem={renderStand}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.standList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="business-outline" size={60} color="#ccc" />
            <Text style={styles.emptyText}>Стенды не найдены</Text>
            {isAdminOrManager() && searchQuery && (
              <Text style={styles.emptySubtext}>
                Попробуйте изменить параметры поиска
              </Text>
            )}
          </View>
        }
      />

      {(profile?.role === 'manager' || profile?.role === 'admin') && (
        <View style={styles.bottomBar}>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={handleAdd}
          >
            <Ionicons name="add-circle" size={24} color="#10b981" />
            <Text style={styles.addButtonText}>Добавить стенд</Text>
          </TouchableOpacity>
        </View>
      )}

      {isAdminOrManager() && <FilterModal />}

      <StandDetailModal
        visible={modalVisible}
        stand={selectedStand}
        onClose={handleCloseModal}
        onToggleFavorite={canUseFavorites() ? toggleFavorite : null}
        isFavorite={selectedStand ? favorites.includes(selectedStand.id) : false}
        userRole={profile?.role}
        onEdit={handleEdit}
        onDelete={handleDelete}
        formatPrice={formatPrice}
      />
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
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  userRole: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  logoutButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 10,
    marginRight: 10,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  filterButton: {
    width: 50,
    height: 50,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  filterButtonActive: {
    backgroundColor: '#e0e7ff',
  },
  filterBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
  },
  resultsInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  resultsText: {
    fontSize: 14,
    color: '#666',
  },
  clearFiltersText: {
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '500',
  },
  standList: {
    padding: 10,
    paddingBottom: 20,
    flexGrow: 1,
  },
  standCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  standImage: {
    width: 100,
    height: 100,
    borderRadius: 10,
    marginRight: 15,
  },
  standInfo: {
    flex: 1,
  },
  standHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  standNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6366f1',
    flex: 1,
  },
  favoriteButton: {
    padding: 5,
    marginLeft: 10,
  },
  standCompany: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  standDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  priceWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  oldPrice: {
    fontSize: 14,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  discountPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ef4444',
  },
  regularPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  discountBadge: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    width: 70,
    alignItems: 'center',
  },
  discountBadgeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 12,
    color: '#999',
    flex: 1,
  },
  bottomBar: {
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0fdf4',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10b981',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterModalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  filterModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  filterModalBody: {
    padding: 20,
    maxHeight: 400,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 15,
    marginBottom: 10,
  },
  filterOption: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 5,
  },
  filterOptionActive: {
    backgroundColor: '#e0e7ff',
  },
  filterOptionText: {
    fontSize: 15,
    color: '#333',
  },
  filterModalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    gap: 10,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#6366f1',
    alignItems: 'center',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
});