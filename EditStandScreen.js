import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase, uploadImage, pickImage } from '../lib/supabase';

export default function EditStandScreen({ route, navigation }) {
  const { stand } = route.params;
  
  const [number, setNumber] = useState(stand.number?.toString() || '');
  const [company, setCompany] = useState(stand.company || '');
  const [description, setDescription] = useState(stand.description || '');
  const [representatives, setRepresentatives] = useState(stand.representatives || '');
  const [location, setLocation] = useState(stand.location || '');
  const [imageUri, setImageUri] = useState(stand.image_url || '');
  const [imageUploading, setImageUploading] = useState(false);
  const [price, setPrice] = useState(stand.price?.toString() || '');
  const [discountPercent, setDiscountPercent] = useState(stand.discount_percent?.toString() || '');
  const [finalPrice, setFinalPrice] = useState(stand.discount_price?.toString() || '');
  const [loading, setLoading] = useState(false);

  // Автоматический расчет итоговой цены
  const calculateFinalPrice = (basePrice, discount) => {
    if (!basePrice || !discount) return '';
    const baseNum = parseInt(basePrice);
    const discountNum = parseInt(discount);
    if (isNaN(baseNum) || isNaN(discountNum) || baseNum <= 0 || discountNum < 0 || discountNum > 100) {
      return '';
    }
    const final = Math.round(baseNum - (baseNum * discountNum / 100));
    return final.toString();
  };

  const handlePriceChange = (value) => {
    setPrice(value);
    const final = calculateFinalPrice(value, discountPercent);
    setFinalPrice(final);
  };

  const handleDiscountChange = (value) => {
    setDiscountPercent(value);
    const final = calculateFinalPrice(price, value);
    setFinalPrice(final);
  };

  // Выбор изображения
  const handlePickImage = async () => {
    const uri = await pickImage();
    if (uri) {
      setImageUri(uri);
    }
  };

  const handleSave = async () => {
    if (!number || !company) {
      Alert.alert('Ошибка', 'Заполните обязательные поля (номер и компанию)');
      return;
    }

    setLoading(true);
    try {
      let imageUrl = stand.image_url;

      // Если выбрано новое изображение и оно не является URL
      if (imageUri && !imageUri.startsWith('http')) {
        setImageUploading(true);
        imageUrl = await uploadImage(imageUri, stand.id);
        setImageUploading(false);
      }

      const updateData = {
        number: parseInt(number),
        company,
        description: description || null,
        representatives: representatives || null,
        location: location || null,
        image_url: imageUrl,
      };

      if (price) {
        updateData.price = parseInt(price);
      } else {
        updateData.price = null;
      }
      
      if (discountPercent) {
        updateData.discount_percent = parseInt(discountPercent);
      } else {
        updateData.discount_percent = null;
      }
      
      if (finalPrice) {
        updateData.discount_price = parseInt(finalPrice);
      } else {
        updateData.discount_price = null;
      }

      const { error } = await supabase
        .from('stands')
        .update(updateData)
        .eq('id', stand.id);

      if (error) throw error;

      Alert.alert('Успешно', 'Стенд обновлен');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Ошибка', error.message);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    Alert.alert(
      'Удаление стенда',
      'Вы уверены, что хотите удалить этот стенд?',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          onPress: async () => {
            setLoading(true);
            try {
              const { error } = await supabase
                .from('stands')
                .delete()
                .eq('id', stand.id);

              if (error) throw error;

              Alert.alert('Успешно', 'Стенд удален');
              navigation.goBack();
            } catch (error) {
              Alert.alert('Ошибка', error.message);
            } finally {
              setLoading(false);
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        {/* Плашка с ID стенда (неизменяемая) */}
        <View style={styles.idContainer}>
          <Text style={styles.idLabel}>ID записи в базе данных:</Text>
          <View style={styles.idBadge}>
            <Text style={styles.idValue}>#{stand.id}</Text>
          </View>
        </View>

        <Text style={styles.label}>Номер стенда *</Text>
        <TextInput
          style={styles.input}
          value={number}
          onChangeText={setNumber}
          placeholder="Введите номер стенда"
          keyboardType="numeric"
          editable={!loading}
        />

        <Text style={styles.label}>Компания *</Text>
        <TextInput
          style={styles.input}
          value={company}
          onChangeText={setCompany}
          placeholder="Введите название компании"
          editable={!loading}
        />

        <Text style={styles.label}>Описание</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Введите описание стенда"
          multiline
          numberOfLines={4}
          editable={!loading}
          textAlignVertical="top"
        />

        <Text style={styles.label}>Представители</Text>
        <TextInput
          style={styles.input}
          value={representatives}
          onChangeText={setRepresentatives}
          placeholder="Иванов И.И., Петров П.П."
          editable={!loading}
        />

        <Text style={styles.label}>Местоположение</Text>
        <TextInput
          style={styles.input}
          value={location}
          onChangeText={setLocation}
          placeholder="Например: Зал A, стенд 5"
          editable={!loading}
        />

        <Text style={styles.label}>Изображение стенда</Text>
        <TouchableOpacity 
          style={styles.imagePickerButton} 
          onPress={handlePickImage}
          disabled={loading || imageUploading}
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="camera-outline" size={40} color="#999" />
              <Text style={styles.imagePlaceholderText}>Выбрать фото</Text>
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>Цена и скидка</Text>
        
        <Text style={styles.label}>Основная цена (₽)</Text>
        <TextInput
          style={styles.input}
          value={price}
          onChangeText={handlePriceChange}
          placeholder="Например: 1000"
          keyboardType="numeric"
          editable={!loading}
        />

        <Text style={styles.label}>Скидка (%)</Text>
        <TextInput
          style={styles.input}
          value={discountPercent}
          onChangeText={handleDiscountChange}
          placeholder="Например: 25"
          keyboardType="numeric"
          editable={!loading}
          maxLength={3}
        />

        <View style={styles.finalPriceContainer}>
          <Text style={styles.finalPriceLabel}>Итоговая цена:</Text>
          <Text style={styles.finalPriceValue}>
            {finalPrice ? `${parseInt(finalPrice).toLocaleString('ru-RU')} ₽` : '—'}
          </Text>
        </View>

        {price && discountPercent && finalPrice && (
          <View style={styles.discountInfo}>
            <Text style={styles.discountInfoText}>
              Экономия: {(parseInt(price) - parseInt(finalPrice)).toLocaleString('ru-RU')} ₽
            </Text>
          </View>
        )}

        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[styles.saveButton, (loading || imageUploading) && styles.disabledButton]}
            onPress={handleSave}
            disabled={loading || imageUploading}
          >
            {(loading || imageUploading) ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.saveButtonText}>Сохранить</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.deleteButton, loading && styles.disabledButton]}
            onPress={handleDelete}
            disabled={loading}
          >
            <Text style={styles.deleteButtonText}>Удалить стенд</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  form: {
    padding: 20,
  },
  idContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f0f0f0',
    padding: 15,
    borderRadius: 10,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  idLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  idBadge: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  idValue: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 5,
    color: '#333',
  },
  sectionLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 15,
    color: '#6366f1',
  },
  input: {
    backgroundColor: 'white',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    fontSize: 16,
  },
  textArea: {
    height: 100,
  },
  imagePickerButton: {
    width: '100%',
    height: 200,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
  },
  finalPriceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  finalPriceLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  finalPriceValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10b981',
  },
  discountInfo: {
    backgroundColor: '#e0e7ff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  discountInfoText: {
    color: '#6366f1',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  buttonContainer: {
    marginTop: 20,
    gap: 10,
  },
  saveButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: '#ef4444',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
});