import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from './lib/supabase';
import { View, Text, ActivityIndicator } from 'react-native';

import AuthScreen from './screens/AuthScreen';
import MainScreen from './screens/MainScreen';
import FavoritesScreen from './screens/FavoritesScreen';
import EditStandScreen from './screens/EditStandScreen';
import AddStandScreen from './screens/AddStandScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function MainTabs({ session }) {
  // Добавляем проверку на наличие session
  if (!session) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text>Загрузка сессии...</Text>
      </View>
    );
  }

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Стенды') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'Избранное') {
            iconName = focused ? 'heart' : 'heart-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#6366f1',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
        tabBarStyle: {
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
      })}
    >
      <Tab.Screen name="Стенды">
        {(props) => (
          <MainScreen 
            {...props} 
            session={session}
          />
        )}
      </Tab.Screen>
      <Tab.Screen name="Избранное">
        {(props) => (
          <FavoritesScreen 
            {...props} 
            session={session}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function LoadingScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#6366f1" />
    </View>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Получаем текущую сессию
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('Initial session:', session?.user?.email);
      setSession(session);
      setLoading(false);
    });

    // Слушаем изменения аутентификации
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('Auth state changed:', _event, session?.user?.email);
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!session ? (
          <Stack.Screen 
            name="Auth" 
            options={{ headerShown: false }}
          >
            {(props) => (
              <AuthScreen 
                {...props} 
                setSession={setSession}
              />
            )}
          </Stack.Screen>
        ) : (
          <Stack.Screen 
            name="MainTabs" 
            options={{ headerShown: false }}
          >
            {(props) => (
              <MainTabs 
                {...props} 
                session={session}
              />
            )}
          </Stack.Screen>
        )}
        <Stack.Screen 
          name="EditStand" 
          component={EditStandScreen}
          options={{ 
            title: 'Редактирование стенда',
            headerStyle: {
              backgroundColor: '#6366f1',
            },
            headerTintColor: '#fff',
          }}
        />
        <Stack.Screen 
          name="AddStand" 
          component={AddStandScreen}
          options={{ 
            title: 'Добавление стенда',
            headerStyle: {
              backgroundColor: '#10b981',
            },
            headerTintColor: '#fff',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}