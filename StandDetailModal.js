import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export default function StandDetailModal({ 
  visible, 
  stand, 
  onClose, 
  onToggleFavorite, 
  isFavorite, 
  userRole,
  onEdit,
  onDelete,
  formatPrice 
}) {
  if (!stand) return null;

  const canFavorite = userRole !== 'guest';
  const canEdit = userRole === 'manager' || userRole === 'admin';
  const hasDiscount = stand.discount_price && stand.discount_price < stand.price;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Заголовок с кнопкой закрытия */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Информация о стенде</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={28} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Изображение стенда */}
            <Image 
              source={{ uri: stand.image_url || 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=200' }} 
              style={styles.detailImage} 
            />

            {/* Основная информация */}
            <View style={styles.detailSection}>
              <View style={styles.titleRow}>
                <Text style={styles.standNumber}>Стенд №{stand.number}</Text>
                {canFavorite && (
                  <TouchableOpacity 
                    onPress={() => onToggleFavorite(stand)}
                    style={styles.favoriteButton}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons 
                      name={isFavorite ? 'heart' : 'heart-outline'} 
                      size={32} 
                      color={isFavorite ? '#ef4444' : '#999'} 
                    />
                  </TouchableOpacity>
                )}
              </View>

              <Text style={styles.companyName}>{stand.company}</Text>
              
              {/* Цены в модальном окне */}
              {stand.price && (
                <View style={styles.modalPriceContainer}>
                  {hasDiscount ? (
                    <>
                      <View style={styles.priceColumn}>
                        <Text style={styles.priceLabel}>Основная цена:</Text>
                        <Text style={styles.modalOldPrice}>{formatPrice(stand.price)}</Text>
                      </View>
                      <View style={styles.priceColumn}>
                        <Text style={styles.priceLabel}>Скидка:</Text>
                        <Text style={styles.discountPercentText}>-{stand.discount_percent}%</Text>
                      </View>
                      <View style={styles.priceColumn}>
                        <Text style={styles.priceLabel}>Итоговая цена:</Text>
                        <Text style={styles.modalDiscountPrice}>{formatPrice(stand.discount_price)}</Text>
                      </View>
                    </>
                  ) : (
                    <View style={styles.priceColumn}>
                      <Text style={styles.priceLabel}>Цена:</Text>
                      <Text style={styles.modalRegularPrice}>{formatPrice(stand.price)}</Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Детальная информация */}
            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>Описание</Text>
              <Text style={styles.descriptionText}>
                {stand.description || 'Описание отсутствует'}
              </Text>
            </View>

            {stand.representatives && (
              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="people-outline" size={18} color="#6366f1" /> Представители
                </Text>
                <Text style={styles.infoText}>{stand.representatives}</Text>
              </View>
            )}

            {stand.location && (
              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="location-outline" size={18} color="#6366f1" /> Местоположение
                </Text>
                <Text style={styles.infoText}>{stand.location}</Text>
              </View>
            )}

            {/* Дополнительная информация */}
            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>Дополнительная информация</Text>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>ID стенда:</Text>
                <Text style={styles.infoValue}>{stand.id}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Дата добавления:</Text>
                <Text style={styles.infoValue}>
                  {stand.created_at ? new Date(stand.created_at).toLocaleDateString('ru-RU') : 'Не указана'}
                </Text>
              </View>

              {hasDiscount && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Экономия:</Text>
                  <Text style={styles.savingsValue}>
                    {formatPrice(stand.price - stand.discount_price)}
                  </Text>
                </View>
              )}
            </View>

            {/* Кнопки для администраторов */}
            {canEdit && (
              <View style={styles.adminButtonsContainer}>
                <TouchableOpacity 
                  style={styles.editButton}
                  onPress={() => {
                    onClose();
                    onEdit(stand);
                  }}
                >
                  <Ionicons name="create-outline" size={20} color="#6366f1" />
                  <Text style={styles.editButtonText}>Редактировать</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.deleteButton}
                  onPress={() => {
                    onClose();
                    onDelete(stand.id);
                  }}
                >
                  <Ionicons name="trash-outline" size={20} color="#ef4444" />
                  <Text style={styles.deleteButtonText}>Удалить</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Кнопка закрытия */}
            <TouchableOpacity style={styles.closeModalButton} onPress={onClose}>
              <Text style={styles.closeModalButtonText}>Закрыть</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    height: '90%',
    width: '100%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 5,
  },
  detailImage: {
    width: width,
    height: 250,
    resizeMode: 'cover',
  },
  detailSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  standNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#6366f1',
    flex: 1,
  },
  favoriteButton: {
    padding: 5,
  },
  companyName: {
    fontSize: 22,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  modalPriceContainer: {
    marginTop: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  priceColumn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
  },
  modalOldPrice: {
    fontSize: 16,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  modalDiscountPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ef4444',
  },
  modalRegularPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  discountPercentText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ef4444',
  },
  savingsValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10b981',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  descriptionText: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  infoText: {
    fontSize: 16,
    color: '#444',
    lineHeight: 22,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 15,
    color: '#666',
  },
  infoValue: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  adminButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e0e7ff',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 10,
    gap: 8,
  },
  editButtonText: {
    color: '#6366f1',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 10,
    gap: 8,
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  closeModalButton: {
    backgroundColor: '#6366f1',
    margin: 20,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeModalButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
});