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

export default function AddStandScreen({ navigation }) {
  const [number, setNumber] = useState('');
  const [company, setCompany] = useState('');
  const [description, setDescription] = useState('');
  const [representatives, setRepresentatives] = useState('');
  const [location, setLocation] = useState('');
  const [imageUri, setImageUri] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [price, setPrice] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [finalPrice, setFinalPrice] = useState('');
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

  const handleAdd = async () => {
    if (!number || !company) {
      Alert.alert('Ошибка', 'Заполните обязательные поля (номер и компанию)');
      return;
    }

    const standNumber = parseInt(number);
    if (isNaN(standNumber) || standNumber <= 0) {
      Alert.alert('Ошибка', 'Введите корректный номер стенда');
      return;
    }

    setLoading(true);
    try {
      // Сначала создаем запись в базе, чтобы получить ID
      const insertData = {
        number: standNumber,
        company: company.trim(),
        description: description.trim() || null,
        representatives: representatives.trim() || null,
        location: location.trim() || null,
        image_url: null, // Временно null
      };

      if (price) {
        insertData.price = parseInt(price);
      }
      
      if (discountPercent) {
        insertData.discount_percent = parseInt(discountPercent);
      }
      
      if (finalPrice) {
        insertData.discount_price = parseInt(finalPrice);
      }

      const { data: newStand, error } = await supabase
        .from('stands')
        .insert([insertData])
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          Alert.alert('Ошибка', 'Стенд с таким номером уже существует');
        } else {
          throw error;
        }
        setLoading(false);
        return;
      }

      // Если есть изображение, загружаем его
      if (imageUri && newStand) {
        setImageUploading(true);
        const imageUrl = await uploadImage(imageUri, newStand.id);
        
        if (imageUrl) {
          // Обновляем запись с URL изображения
          await supabase
            .from('stands')
            .update({ image_url: imageUrl })
            .eq('id', newStand.id);
        }
        setImageUploading(false);
      }

      Alert.alert('Успешно', 'Стенд добавлен');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Ошибка', error.message);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.label}>Номер стенда <Text style={styles.required}>*</Text></Text>
        <TextInput
          style={styles.input}
          value={number}
          onChangeText={setNumber}
          placeholder="Например: 101"
          keyboardType="numeric"
          editable={!loading}
          maxLength={5}
        />

        <Text style={styles.label}>Компания <Text style={styles.required}>*</Text></Text>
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

        <TouchableOpacity 
          style={[styles.addButton, (loading || imageUploading) && styles.disabledButton]}
          onPress={handleAdd}
          disabled={loading || imageUploading}
        >
          {(loading || imageUploading) ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.addButtonText}>Добавить стенд</Text>
          )}
        </TouchableOpacity>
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
  required: {
    color: '#ef4444',
    fontSize: 14,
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
  addButton: {
    backgroundColor: '#10b981',
    paddingVertical: 15,
    borderRadius: 10,
    marginTop: 20,
    alignItems: 'center',
  },
  addButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
});