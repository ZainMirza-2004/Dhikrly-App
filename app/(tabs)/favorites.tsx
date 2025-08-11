import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeInUp, FadeInRight, Layout } from 'react-native-reanimated';
import { Heart, BookOpen, ChevronRight } from 'lucide-react-native';
import { dhikrData } from '../../data/dhikrData';
import ArabicText from '@/components/ArabicText';
import { useUser } from '../../contexts/UserContext';

interface DhikrItem {
  id: string;
  arabic: string;
  transliteration: string;
  translation: string;
  virtue: string;
  title: string;
  count?: number;
}

interface DhikrCategory {
  title: string;
  items: DhikrItem[];
}

interface DhikrData {
  [key: string]: DhikrCategory;
}

export default function FavoritesScreen() {
  const [favoriteDhikr, setFavoriteDhikr] = useState<any[]>([]);
  const router = useRouter();
  const { isDarkMode } = useUser();
  const styles = getStyles(isDarkMode);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      const favorites = await AsyncStorage.getItem('favorites');
      if (favorites) {
        const favoriteIds = JSON.parse(favorites);
        const favoritesList: any[] = [];
        
        for (const [categoryId, category] of Object.entries(dhikrData as DhikrData)) {
          for (const dhikr of category.items) {
            if (favoriteIds.includes(dhikr.id)) {
              favoritesList.push(dhikr);
            }
          }
        }
        
        setFavoriteDhikr(favoritesList);
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  const handleDhikrPress = (dhikrId: string) => {
    router.push(`/dhikr/${dhikrId}`);
  };

  if (favoriteDhikr.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Animated.View 
            entering={FadeInUp.delay(200).duration(600)}
            style={styles.emptyIcon}
          >
            <Heart size={64} color="#E5E7EB" />
          </Animated.View>
          <Animated.Text 
            entering={FadeInUp.delay(400).duration(600)}
            style={styles.emptyTitle}
          >
            No Favorites Yet
          </Animated.Text>
          <Animated.Text 
            entering={FadeInUp.delay(600).duration(600)}
            style={styles.emptySubtitle}
          >
            Start exploring dhikr and tap the heart icon to add them to your favorites
          </Animated.Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View 
          entering={FadeInUp.delay(200).duration(600)}
          style={styles.header}
        >
          <Text style={styles.title}>Your Favorites</Text>
          <Text style={styles.subtitle}>
            {favoriteDhikr.length} dhikr saved for quick access
          </Text>
        </Animated.View>

        <View style={styles.favoritesContainer}>
          {favoriteDhikr.map((dhikr, index) => (
            <Animated.View
              key={dhikr.id}
              entering={FadeInRight.delay(300 + index * 100).duration(500)}
              layout={Layout.springify()}
            >
              <TouchableOpacity
                style={styles.dhikrCard}
                onPress={() => handleDhikrPress(dhikr.id)}
                activeOpacity={0.8}
              >
                <View style={styles.dhikrIcon}>
                  <BookOpen size={24} color="#2E7D32" />
                </View>
                <View style={styles.dhikrContent}>
                  <Text style={styles.dhikrTitle} numberOfLines={2}>
                    {dhikr.title}
                  </Text>
                  {dhikr.virtue && (
                    <Text style={styles.dhikrVirtue} numberOfLines={1}>
                      {dhikr.virtue}
                    </Text>
                  )}
                  {dhikr.count && (
                    <Text style={styles.dhikrCount}>
                      Repeat {dhikr.count} times
                    </Text>
                  )}
                </View>
                <ChevronRight size={20} color="#9CA3AF" />
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (isDarkMode: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: isDarkMode ? '#181A20' : '#FAFAFA',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    color: isDarkMode ? '#E5E7EB' : '#1F2937',
    marginBottom: 8,
    lineHeight: 34,
    paddingTop: 2,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
    lineHeight: 20,
    paddingTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyIcon: {
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: isDarkMode ? '#E5E7EB' : '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
    lineHeight: 28,
    paddingTop: 2,
  },
  emptySubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    paddingTop: 2,
  },
  favoritesContainer: {
    paddingHorizontal: 24,
    gap: 16,
  },
  dhikrCard: {
    backgroundColor: isDarkMode ? '#263238' : '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  dhikrIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: isDarkMode ? '#374151' : '#E8F5E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  dhikrContent: {
    flex: 1,
  },
  dhikrTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    color: isDarkMode ? '#E5E7EB' : '#1F2937',
    lineHeight: 20,
    marginBottom: 4,
    paddingTop: 2,
  },
  dhikrVirtue: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
    lineHeight: 16,
    marginBottom: 4,
    paddingTop: 2,
  },
  dhikrTranslation: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
    lineHeight: 18,
    marginBottom: 4,
    paddingTop: 2,
  },
  dhikrCount: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#FFC107' : '#FFC107',
    lineHeight: 16,
    paddingTop: 2,
  },
});