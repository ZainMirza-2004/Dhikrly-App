import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeInUp, FadeInRight, Layout } from 'react-native-reanimated';
import { ArrowLeft, BookOpen, ChevronRight, RotateCcw, CircleCheck as CheckCircle } from 'lucide-react-native';
import { dhikrData } from '../../data/dhikrData';
import { useUser } from '../../contexts/UserContext';

interface DhikrProgress {
  [key: string]: {
    count: number;
    completed: boolean;
    lastUpdated: string;
  };
}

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

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isDarkMode } = useUser();
  const [dhikrProgress, setDhikrProgress] = useState<DhikrProgress>({});
  const category = (dhikrData as DhikrData)[id];

  useEffect(() => {
    if (category) {
      loadCategoryProgress();
    }
  }, [category]);

  const loadCategoryProgress = async () => {
    try {
      const progress: DhikrProgress = {};
      
      for (const dhikr of category.items) {
        const progressKey = `dhikr_progress_${dhikr.id}`;
        const savedProgress = await AsyncStorage.getItem(progressKey);
        if (savedProgress) {
          progress[dhikr.id] = JSON.parse(savedProgress);
        } else {
          progress[dhikr.id] = {
            count: 0,
            completed: false,
            lastUpdated: new Date().toISOString()
          };
        }
      }
      
      setDhikrProgress(progress);
    } catch (error) {
      console.error('Error loading category progress:', error);
    }
  };

  const styles = getStyles(isDarkMode);

  if (!category) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Category not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleBack = () => {
    // Navigate back to home screen instead of previous screen
    router.push('/(tabs)');
  };

  const handleDhikrPress = (dhikrId: string) => {
    router.push(`/dhikr/${dhikrId}`);
  };

  const getProgressPercentage = () => {
    const completedCount = Object.values(dhikrProgress).filter(p => p.completed).length;
    return (completedCount / category.items.length) * 100;
  };

  const progressPercentage = getProgressPercentage();
  const completedCount = Object.values(dhikrProgress).filter(p => p.completed).length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Fixed Header */}
      <Animated.View 
        entering={FadeInUp.delay(200).duration(600)}
        style={styles.fixedHeader}
      >
        <TouchableOpacity 
          style={styles.backButton}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <ArrowLeft size={24} color={isDarkMode ? '#F4F4F4' : '#1F2937'} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.title}>{category.title}</Text>
          <Text style={styles.subtitle}>
            {completedCount} of {category.items.length} completed ({Math.round(progressPercentage)}%)
          </Text>
        </View>
      </Animated.View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Progress Bar */}
        <Animated.View 
          entering={FadeInUp.delay(400).duration(600)}
          style={styles.progressBarContainer}
        >
          <View style={styles.progressBar}>
            <Animated.View 
              style={[
                styles.progressBarFill, 
                { width: `${progressPercentage}%`, backgroundColor: isDarkMode ? '#059669' : '#2E7D32' }
              ]}
              layout={Layout.springify()}
            />
          </View>
        </Animated.View>
        {/* Dhikr List */}
        <View style={styles.dhikrContainer}>
          {category.items.map((dhikr, index) => {
            const progress = dhikrProgress[dhikr.id];
            const isCompleted = progress?.completed || false;
            return (
              <Animated.View
                key={dhikr.id}
                entering={FadeInRight.delay(300 + index * 100).duration(500)}
                layout={Layout.springify()}
              >
                <TouchableOpacity
                  style={[
                    styles.dhikrCompactCard,
                    isCompleted && styles.dhikrCardCompleted
                  ]}
                  onPress={() => handleDhikrPress(dhikr.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={styles.dhikrTitleOnly}
                    numberOfLines={2}
                    ellipsizeMode="tail"
                  >
                    {dhikr.title}
                  </Text>
                  <View style={[
                    styles.dhikrTickCircle,
                    isCompleted ? styles.dhikrTickCircleCompleted : styles.dhikrTickCircleIncomplete
                  ]}>
                    {isCompleted ? <CheckCircle size={18} color="#fff" /> : null}
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function getStyles(isDarkMode: boolean) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDarkMode ? '#181A20' : '#FAFAFA',
    },
    fixedHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 24,
      paddingTop: 16,
      paddingBottom: 16,
      backgroundColor: isDarkMode ? '#181A20' : '#FAFAFA',
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#23262F' : '#E5E7EB',
      zIndex: 100,
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 24,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 24,
      paddingTop: 16,
      paddingBottom: 16,
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },
    headerContent: {
      flex: 1,
    },
    title: {
      fontSize: 24,
      fontFamily: 'Inter-Bold',
      color: isDarkMode ? '#F4F4F4' : '#1F2937',
      marginBottom: 4,
    },
    subtitle: {
      fontSize: 14,
      fontFamily: 'Inter-Regular',
      color: isDarkMode ? '#B0B0B0' : '#6B7280',
    },
    progressBarContainer: {
      paddingHorizontal: 24,
      marginTop: 24,
      marginBottom: 24,
    },
    progressBar: {
      height: 8,
      backgroundColor: isDarkMode ? '#353945' : '#E5E7EB',
      borderRadius: 4,
      overflow: 'hidden',
    },
    progressBarFill: {
      height: '100%',
      backgroundColor: '#2E7D32',
      borderRadius: 4,
    },
    errorContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    errorText: {
      fontSize: 18,
      fontFamily: 'Inter-Medium',
      color: '#EF4444',
    },
    dhikrContainer: {
      paddingHorizontal: 24,
      gap: 16,
    },
    dhikrCompactCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: isDarkMode ? '#23262F' : '#fff',
      borderRadius: 12,
      paddingVertical: 18,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: isDarkMode ? '#23262F' : '#E5E7EB',
      marginBottom: 8,
      minHeight: 56,
    },
    dhikrCardCompleted: {
      backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4',
      borderColor: isDarkMode ? '#059669' : '#059669',
    },
    dhikrTitleOnly: {
      fontSize: 15,
      fontFamily: 'Inter-Medium',
      color: isDarkMode ? '#F4F4F4' : '#1F2937',
      flex: 1,
      marginRight: 12,
    },
    dhikrTickCircle: {
      width: 24,
      height: 24,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    dhikrTickCircleCompleted: {
      backgroundColor: '#059669',
    },
    dhikrTickCircleIncomplete: {
      backgroundColor: isDarkMode ? '#353945' : '#E5E7EB',
    },
  });
}