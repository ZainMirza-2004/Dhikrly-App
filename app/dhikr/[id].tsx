import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView, Platform, Dimensions, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  withSequence,
  withTiming,
  interpolate,
  runOnJS,
  FadeInUp, 
  FadeInDown,
  BounceIn,
  Easing
} from 'react-native-reanimated';
import { ArrowLeft, Heart, CircleCheck as CheckCircle, Star, RotateCcw, Play, Home, Info, Share2 } from 'lucide-react-native';
import { dhikrData } from '../../data/dhikrData';
import ArabicText from '@/components/ArabicText';
import LottieView from 'lottie-react-native';
import { useUser } from '../../contexts/UserContext';
import TargetChangePopup from '../../components/TargetChangePopup';
import Svg, { Path, Rect, Defs, Mask } from 'react-native-svg';
import { SafeAreaView as RNSafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';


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

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const GEMINI_API_KEY = Constants.expoConfig?.extra?.GEMINI_API_KEY;

export default function DhikrScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isDarkMode } = useUser();
  const styles = getStyles(isDarkMode);
  
  const [dhikr, setDhikr] = useState<any>(null);
  const [categoryId, setCategoryId] = useState<string>('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [currentCount, setCurrentCount] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [nextDhikr, setNextDhikr] = useState<any>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showTargetPopup, setShowTargetPopup] = useState(false);
  const [targetPopupType, setTargetPopupType] = useState<'increment' | 'decrement' | null>(null);
  const [pendingTargetChange, setPendingTargetChange] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dhikrNotFound, setDhikrNotFound] = useState(false);

  
  const heartScale = useSharedValue(1);
  const counterScale = useSharedValue(1);
  const counterRotation = useSharedValue(0);
  const completeScale = useSharedValue(1);
  const progressScale = useSharedValue(0);

  // Tick animation shared values
  const tickScale = useSharedValue(0.7);
  const tickOpacity = useSharedValue(0);

  const todayKey = new Date().toISOString().split('T')[0];

  // Helper to get today's completed dhikr IDs
  const getCompletedDhikrIds = async () => {
    const key = `completedDhikrIds_${todayKey}`;
    const ids = await AsyncStorage.getItem(key);
    return ids ? JSON.parse(ids) : [];
  };

  // Helper to set today's completed dhikr IDs
  const setCompletedDhikrIds = async (ids: string[]) => {
    const key = `completedDhikrIds_${todayKey}`;
    await AsyncStorage.setItem(key, JSON.stringify(ids));
  };

  // Helper to check and update missed days
  const checkAndHandleMissedDays = async () => {
    const today = new Date().toISOString().split('T')[0];
    const lastMissedDate = await AsyncStorage.getItem('lastMissedDate');
    let consecutiveMisses = parseInt(await AsyncStorage.getItem('consecutiveMissedDays') || '0');
    const dailyGoal = parseInt(await AsyncStorage.getItem('dailyGoal') || '5');
    const todayCount = parseInt(await AsyncStorage.getItem('todayCount') || '0');

    if (todayCount < dailyGoal) {
      // Missed today
      if (lastMissedDate) {
        const prevDate = new Date(lastMissedDate);
        const currDate = new Date(today);
        const diff = (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
        if (diff === 1) {
          consecutiveMisses += 1;
        } else if (diff > 1) {
          consecutiveMisses = 1;
        }
      } else {
        consecutiveMisses = 1;
      }
      await AsyncStorage.setItem('consecutiveMissedDays', consecutiveMisses.toString());
      await AsyncStorage.setItem('lastMissedDate', today);
      if (consecutiveMisses >= 3) {
        setShowTargetPopup(true);
        setTargetPopupType('decrement');
        setPendingTargetChange(Math.max(1, dailyGoal - 1));
        await AsyncStorage.setItem('consecutiveMissedDays', '0');
        return true; // Popup shown
      }
    } else {
      // Hit the goal today, reset misses
      await AsyncStorage.setItem('consecutiveMissedDays', '0');
      await AsyncStorage.setItem('lastMissedDate', today);
    }
    return false;
  };

  async function checkAndResetDailyProgress() {
    const today = new Date().toISOString().split('T')[0];
    const lastDate = await AsyncStorage.getItem('lastTodayCountDate');
    if (lastDate !== today) {
      await AsyncStorage.setItem('todayCount', '0');
      await AsyncStorage.setItem('lastTodayCountDate', today);
      // Optionally reset other daily progress keys here if needed
    }
  }

  useEffect(() => {
    findDhikr();
    checkFavoriteStatus();
    loadProgress();
  }, [id]);

  const findDhikr = () => {
    setIsLoading(true);
    setDhikrNotFound(false);
    
    for (const [catId, category] of Object.entries(dhikrData as DhikrData)) {
      const foundDhikr = category.items.find((item: DhikrItem) => item.id === id);
      if (foundDhikr) {
        setDhikr(foundDhikr);
        setCategoryId(catId);
        
        // Find next dhikr in the same category
        const currentIndex = category.items.findIndex((item: DhikrItem) => item.id === id);
        if (currentIndex < category.items.length - 1) {
          setNextDhikr(category.items[currentIndex + 1]);
        }
        setIsLoading(false);
        return;
      }
    }
    
    // If we get here, dhikr was not found
    setDhikrNotFound(true);
    setIsLoading(false);
  };

  const checkFavoriteStatus = async () => {
    try {
      const favorites = await AsyncStorage.getItem('favorites');
      if (favorites) {
        const favoriteIds = JSON.parse(favorites);
        setIsFavorite(favoriteIds.includes(id));
      }
    } catch (error) {
      console.error('Error checking favorite status:', error);
    }
  };

  const loadProgress = async () => {
    try {
      const progressKey = `dhikr_progress_${id}`;
      const savedProgress = await AsyncStorage.getItem(progressKey);
      if (savedProgress) {
        const progress = JSON.parse(savedProgress);
        setCurrentCount(progress.count || 0);
        setIsCompleted(progress.completed || false);
        
        if (progress.completed) {
          progressScale.value = 1;
        } else {
          progressScale.value = dhikr?.count ? progress.count / dhikr.count : 0;
        }
      }
    } catch (error) {
      console.error('Error loading progress:', error);
    }
  };

  const saveProgress = async (count: number, completed: boolean) => {
    try {
      const progressKey = `dhikr_progress_${id}`;
      const progress = { count, completed, lastUpdated: new Date().toISOString() };
      await AsyncStorage.setItem(progressKey, JSON.stringify(progress));
      
      // Update category progress
      await updateCategoryProgress();
    } catch (error) {
      console.error('Error saving progress:', error);
    }
  };

  const updateCategoryProgress = async () => {
    try {
      const categoryProgressKey = `category_progress_${categoryId}`;
      const category = (dhikrData as DhikrData)[categoryId];
      
      let completedCount = 0;
      for (const item of category.items as DhikrItem[]) {
        const itemProgressKey = `dhikr_progress_${item.id}`;
        const itemProgress = await AsyncStorage.getItem(itemProgressKey);
        if (itemProgress) {
          const progress = JSON.parse(itemProgress);
          if (progress.completed) {
            completedCount++;
          }
        }
      }
      
      const categoryProgress = {
        completed: completedCount,
        total: category.items.length,
        percentage: (completedCount / category.items.length) * 100,
        lastUpdated: new Date().toISOString()
      };
      
      await AsyncStorage.setItem(categoryProgressKey, JSON.stringify(categoryProgress));
    } catch (error) {
      console.error('Error updating category progress:', error);
    }
  };

  const updateWeeklyProgress = async (dateKey: string, todayCount: number) => {
    try {
      const weeklyProgress = await AsyncStorage.getItem('weeklyProgress');
      let weekData = weeklyProgress ? JSON.parse(weeklyProgress) : [];
      
      // Find if we already have data for this date
      const existingIndex = weekData.findIndex((day: any) => day.date === dateKey);
      
      if (existingIndex >= 0) {
        // Update existing day
        weekData[existingIndex].count = todayCount;
      } else {
        // Add new day
        weekData.push({ date: dateKey, count: todayCount });
      }
      
      // Keep only last 7 days
      weekData = weekData.slice(-7);
      
      await AsyncStorage.setItem('weeklyProgress', JSON.stringify(weekData));
    } catch (error) {
      console.error('Error updating weekly progress:', error);
    }
  };

  // Update overall progress (fixed logic)
  const updateOverallProgress = async (isAdding: boolean) => {
    await checkAndResetDailyProgress();
    try {
      const lastDate = await AsyncStorage.getItem('lastCompletionDate');
      let streak = await AsyncStorage.getItem('streak');
      let currentStreak = streak ? parseInt(streak) : 0;
      
      // --- Daily Target Increment Logic ---
      let consecutiveCompletions = parseInt(await AsyncStorage.getItem('consecutiveDailyGoalCompletions') || '0');
      let lastGoalCompletionDate = await AsyncStorage.getItem('lastGoalCompletionDate');
      // ---
      
      if (isAdding) {
        // Get current completed IDs and today's count
        let completedIds = await getCompletedDhikrIds();
        let todayCount = parseInt(await AsyncStorage.getItem('todayCount') || '0');
        
        if (!completedIds.includes(id)) {
          // Add this dhikr to completed list
          completedIds.push(id);
          await setCompletedDhikrIds(completedIds);
          
          // Increment today's count
          todayCount += 1;
          await AsyncStorage.setItem('todayCount', todayCount.toString());
          await AsyncStorage.setItem('lastTodayCountDate', todayKey);
          await AsyncStorage.setItem('lastCompletionDate', todayKey);

          // Store last read dhikr and category for continuation card
          await AsyncStorage.setItem('last_read_dhikr', id);
          await AsyncStorage.setItem('last_read_category', categoryId);
          
          // Update streak logic
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yesterdayKey = yesterday.toISOString().split('T')[0];
          
          if (lastDate === yesterdayKey) {
            // Consecutive day - increment streak
            currentStreak += 1;
          } else if (lastDate !== todayKey) {
            // New day or first time - start streak at 1
            currentStreak = 1;
            // Reset consecutive completions for new day
            await AsyncStorage.setItem('consecutiveDailyGoalCompletions', '0');
          }
          // If same day, keep current streak
          
          await AsyncStorage.setItem('streak', currentStreak.toString());
          
          // Update days active - increment only if this is the first dhikr of the day
          if (todayCount === 1) {
            const daysActive = await AsyncStorage.getItem('daysActive');
            const currentDaysActive = daysActive ? parseInt(daysActive) : 0;
            await AsyncStorage.setItem('daysActive', (currentDaysActive + 1).toString());
          }
          
          // Update weekly progress
          await updateWeeklyProgress(todayKey, todayCount);
          
          // Check if daily goal was reached
          const dailyGoal = await AsyncStorage.getItem('dailyGoal');
          const goal = dailyGoal ? parseInt(dailyGoal) : 5;
          if (todayCount === goal) {
            // --- Daily Target Increment Logic ---
            const today = new Date().toISOString().split('T')[0];
            if (lastGoalCompletionDate) {
              const prevDate = new Date(lastGoalCompletionDate);
              const currDate = new Date(today);
              const diff = (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
              if (diff === 1) {
                consecutiveCompletions += 1;
              } else if (diff > 1) {
                consecutiveCompletions = 1;
              }
            } else {
              consecutiveCompletions = 1;
            }
            await AsyncStorage.setItem('consecutiveDailyGoalCompletions', consecutiveCompletions.toString());
            await AsyncStorage.setItem('lastGoalCompletionDate', today);
            if (consecutiveCompletions >= 3) {
              // Offer to increment by 2
              setShowTargetPopup(true);
              setTargetPopupType('increment');
              setPendingTargetChange(goal + 2);
              await AsyncStorage.setItem('consecutiveDailyGoalCompletions', '0');
              return; // Wait for user action
            }
            // ---
            // Daily goal reached! Show celebration
            const lastCelebrationDate = await AsyncStorage.getItem('lastDailyGoalCelebration');
            if (lastCelebrationDate !== today) {
              await AsyncStorage.setItem('lastDailyGoalCelebration', today);
              setShowConfetti(true);
              setTimeout(() => {
                setShowConfetti(false);
              }, 3000);
              if (Platform.OS !== 'web') {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }
            }
          }
          
          // Increment total completed only once per dhikr
          const total = await AsyncStorage.getItem('totalCompleted');
          const currentTotal = total ? parseInt(total) : 0;
          await AsyncStorage.setItem('totalCompleted', (currentTotal + 1).toString());
        }
      } else {
        // Removing dhikr
        let completedIds = await getCompletedDhikrIds();
        let todayCount = parseInt(await AsyncStorage.getItem('todayCount') || '0');
        
        if (completedIds.includes(id)) {
          completedIds = completedIds.filter((did: string) => did !== id);
          await setCompletedDhikrIds(completedIds);
          
          // Decrement today's count
          todayCount = Math.max(0, todayCount - 1);
          await AsyncStorage.setItem('todayCount', todayCount.toString());
          
          // Update weekly progress
          await updateWeeklyProgress(todayKey, todayCount);
          
          // Decrement total completed when removing
          const total = await AsyncStorage.getItem('totalCompleted');
          const currentTotal = total ? parseInt(total) : 0;
          if (currentTotal > 0) {
            await AsyncStorage.setItem('totalCompleted', (currentTotal - 1).toString());
          }
        }
      }
      // At the end of the day, check for missed days (only if not already handled)
      await checkAndHandleMissedDays();
    } catch (error) {
      console.error('Error updating overall progress:', error);
    }
  };

  // Handler for popup OK
  const handleTargetPopupOk = async () => {
    if (targetPopupType === 'increment' && pendingTargetChange) {
      await AsyncStorage.setItem('dailyGoal', pendingTargetChange.toString());
    } else if (targetPopupType === 'decrement' && pendingTargetChange) {
      await AsyncStorage.setItem('dailyGoal', Math.max(1, pendingTargetChange).toString());
    }
    setShowTargetPopup(false);
    setTargetPopupType(null);
    setPendingTargetChange(null);
  };

  // Handler for popup Cancel
  const handleTargetPopupCancel = () => {
    setShowTargetPopup(false);
    setTargetPopupType(null);
    setPendingTargetChange(null);
  };

  const triggerHapticFeedback = () => {
    if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const handleBack = () => {
    // Navigate back to category screen instead of previous screen
    router.push(`/category/${categoryId}`);
  };

  const handleToggleFavorite = async () => {
    try {
      const favorites = await AsyncStorage.getItem('favorites');
      let favoriteIds: string[] = favorites ? JSON.parse(favorites) : [];
      
      if (isFavorite) {
        favoriteIds = favoriteIds.filter(fav => fav !== id);
      } else {
        favoriteIds.push(id as string);
      }
      
      await AsyncStorage.setItem('favorites', JSON.stringify(favoriteIds));
      setIsFavorite(!isFavorite);
      
      heartScale.value = withSequence(
        withSpring(1.3),
        withSpring(1)
      );
      
      triggerHapticFeedback();
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const handleCounterPress = () => {
    if (isCompleted) return;
    
    const targetCount = dhikr?.count || 1;
    const newCount = currentCount + 1;
    const remaining = Math.max(targetCount - newCount, 0);
    
    // Trigger haptic feedback
    triggerHapticFeedback();
    
    // Animate counter
    counterScale.value = withSequence(
      withSpring(1.3, { damping: 8, stiffness: 200 }),
      withSpring(1, { damping: 8, stiffness: 200 })
    );
    
    // Vibration animation
    counterRotation.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-5, { duration: 50 }),
      withTiming(5, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
    
    // Update progress
    progressScale.value = withSpring(newCount / targetCount);
    
    setCurrentCount(newCount);
    
    if (remaining <= 0) {
      setIsCompleted(true);
      completeScale.value = withSequence(
        withSpring(1.3),
        withSpring(1)
      );
      // Animate tick (CheckCircle) for a more fluid effect
      tickScale.value = 0.7;
      tickOpacity.value = 0;
      tickScale.value = withSpring(1, { damping: 7, stiffness: 180 });
      tickOpacity.value = withTiming(1, { duration: 350, easing: Easing.out(Easing.exp) });
      // Save completion
      runOnJS(saveProgress)(newCount, true);
      runOnJS(updateOverallProgress)(true);
      
      // Celebrate completion with haptic feedback
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      
      // Navigate to next dhikr or back after a short delay
        setTimeout(() => {
          if (nextDhikr) {
            router.push(`/dhikr/${nextDhikr.id}`);
          } else {
            router.back();
          }
      }, 1500);
    } else {
      runOnJS(saveProgress)(newCount, false);
    }
  };

  const handleReset = async () => {
    const wasCompleted = isCompleted;
    setCurrentCount(0);
    setIsCompleted(false);
    progressScale.value = withSpring(0);
    await saveProgress(0, false);
    triggerHapticFeedback();
    if (wasCompleted) {
      await updateOverallProgress(false);
    }
  };

  const handleNextDhikr = () => {
    if (nextDhikr) {
      router.push(`/dhikr/${nextDhikr.id}`);
    } else {
      router.back();
    }
  };

  const animatedCounterStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: counterScale.value },
    ],
  }));

  const animatedHeartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const animatedProgressStyle = useAnimatedStyle(() => {
    const scale = interpolate(progressScale.value, [0, 1], [0.8, 1]);
    const opacity = interpolate(progressScale.value, [0, 1], [0.3, 1]);
    
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  const animatedCompleteStyle = useAnimatedStyle(() => ({
    transform: [{ scale: completeScale.value }],
  }));

  // Animated style for tick (CheckCircle)
  const animatedTickStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tickScale.value }],
    opacity: tickOpacity.value,
  }));

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (dhikrNotFound) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Dhikr not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!dhikr) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Dhikr not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const targetCount = dhikr.count || 1;
  const progressPercentage = (currentCount / targetCount) * 100;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Dhikr Title */}
        <Animated.View 
          entering={FadeInUp.delay(300).duration(600)}
          style={styles.titleContainer}
        >
          <Text style={styles.dhikrTitle}>
            {dhikr.title}
          </Text>
        </Animated.View>

        {/* Main Content */}
        <Animated.View 
          entering={FadeInUp.delay(400).duration(600)}
          style={styles.contentCard}
        >
            <View style={styles.arabicContainer}>
              <ArabicText 
              size={21} 
              color={isDarkMode ? '#F8FAFF' : '#F8FAFF'}
              style={{ 
                color: isDarkMode ? '#F8FAFF' : '#F8FAFF', // force override
                marginBottom: 20, 
                lineHeight: 48,
                textAlign: 'left',
                writingDirection: 'rtl',
                direction: 'rtl',
                fontWeight: 'bold',
                letterSpacing: 0.5,
              }}
              >
                {dhikr.arabic}
              </ArabicText>
            </View>
            
          <Text style={styles.dhikrTransliteration}>
              {dhikr.transliteration}
            </Text>
            
          <Text style={styles.dhikrTranslation}>
              {dhikr.translation}
            </Text>
        </Animated.View>
      </ScrollView>

      {/* Sticky Back and Favorite Buttons */}
      <Animated.View 
        entering={FadeInUp.delay(200).duration(600)}
        style={styles.stickyButtons}
      >
        <TouchableOpacity 
          style={styles.backButton}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <ArrowLeft size={24} color={isDarkMode ? '#F8FAFF' : '#1F2937'} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.homeButton}
          onPress={() => router.push('/(tabs)')}
          activeOpacity={0.7}
        >
          <Home size={24} color={isDarkMode ? '#F8FAFF' : '#1F2937'} />
        </TouchableOpacity>
        </Animated.View>

      {/* Fixed Toolbar - Updated Design */}
      <RNSafeAreaView edges={['bottom']} style={styles.toolbarSafeArea}>
        <View style={styles.toolbarContainer}>
          {/* SVG Notch - much deeper, wider, and visible */}
          <Svg
            width={"100%"}
            height={100}
            style={styles.toolbarSvg}
            viewBox="0 0 375 100"
            preserveAspectRatio="none"
          >
            {/* Notch filled with screen background color, drawn first */}
            <Path
              d="M150,0 Q160,50 187.5,60 Q215,50 225,0 Q187.5,0 150,0 Z"
              fill="#1F2937"
            />
            {/* Main bar with inward curve, drawn on top */}
            <Path
              d="M0,0 L155,0 C165,45 210,45 220,0 L375,0 L375,100 L0,100 Z"
              fill="#2A3B3C"
            />
          </Svg>
          {/* Central Counter Button with original animation and tick/check */}
          <Animated.View
            style={[
              styles.centralButtonWrapper,
              animatedCounterStyle,
            ]}
          >
          <TouchableOpacity
            onPress={handleCounterPress}
              style={styles.centralButton}
            disabled={isCompleted}
          >
              {/* Only show count if not completed and count > 0, else show tick */}
              {!isCompleted && (dhikr?.count || 1) - currentCount > 0 ? (
                <Text style={styles.centralButtonText}>
                  {(dhikr?.count || 1) - currentCount}
                  </Text>
              ) : null}
              {/* Animated tick/check when completed */}
              {isCompleted && (
                <Animated.View style={styles.tickIconCentered}>
                  <CheckCircle size={36} color="#fff" />
                </Animated.View>
              )}
            </TouchableOpacity>
          </Animated.View>
          {/* Toolbar Icons - spaced out, moved up */}
          <View style={{ position: 'absolute', top: 8, left: 32, flexDirection: 'row', alignItems: 'center', zIndex: 2 }}>
            <TouchableOpacity style={[styles.toolbarIconBtn, { marginLeft: 0.5, marginRight: 16 }]} onPress={handleCounterPress} activeOpacity={0.7}>
              <Play size={24} color="#abbdbc" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolbarIconBtn} onPress={() => {}} activeOpacity={0.7}>
              <Info size={24} color="#abbdbc" />
            </TouchableOpacity>
            </View>
          <View style={{ position: 'absolute', top: 8, right: 32, flexDirection: 'row', alignItems: 'center', zIndex: 2 }}>
            <TouchableOpacity style={styles.toolbarIconBtn} onPress={() => {}} activeOpacity={0.7}>
              <Share2 size={24} color="#abbdbc" />
          </TouchableOpacity>
            <TouchableOpacity style={[styles.toolbarIconBtn, { marginLeft: 16 }]} onPress={handleToggleFavorite} activeOpacity={0.7}>
              <Heart size={24} color={isFavorite ? "#00BFA5" : "#abbdbc"} fill={isFavorite ? "#00BFA5" : "none"} />
            </TouchableOpacity>
          </View>
        </View>
      </RNSafeAreaView>
      {/* Confetti Celebration */}
      {showConfetti && (
        <Animated.View 
          style={[
            StyleSheet.absoluteFill,
            { zIndex: 9998, justifyContent: 'center', alignItems: 'center' }
          ]}
          pointerEvents="none"
        >
          <LottieView
            source={require('../../assets/images/Confetti.json')}
            autoPlay
            loop={false}
            style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT }}
          />
          <Animated.Text
            style={{
              position: 'absolute',
              fontSize: 32,
              fontWeight: 'bold',
              color: '#2E7D32',
              textAlign: 'center',
              textShadowColor: '#FFF',
              textShadowOffset: { width: 0, height: 2 },
              textShadowRadius: 2,
            }}
          >
 
          </Animated.Text>
        </Animated.View>
      )}
      <TargetChangePopup
        isVisible={showTargetPopup}
        onOk={handleTargetPopupOk}
        onCancel={handleTargetPopupCancel}
        message={
          targetPopupType === 'increment'
            ? 'You’ve hit your daily target 3 days in a row! Would you like to increase your daily target by 2?'
            : targetPopupType === 'decrement'
            ? 'You’ve missed your daily target 3 days in a row. Would you like to decrease your daily target by 1?'
            : ''
        }
        isDarkMode={isDarkMode}
      />
    </SafeAreaView>
  );
}

const getStyles = (isDarkMode: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: isDarkMode ? '#1F2937' : '#FAFAFA',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120, // Increased padding to account for toolbar
    paddingTop: 80, // Add padding to account for sticky buttons
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    // Make visually prominent: translucent light in dark mode, subtle dark in light mode
    backgroundColor: isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(31,41,55,0.12)',
    borderWidth: 1.5,
    borderColor: isDarkMode ? 'rgba(255,255,255,0.25)' : 'rgba(31,41,55,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: isDarkMode ? '#000' : '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  homeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    // Make visually prominent: translucent light in dark mode, subtle dark in light mode
    backgroundColor: isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(31,41,55,0.12)',
    borderWidth: 1.5,
    borderColor: isDarkMode ? 'rgba(255,255,255,0.25)' : 'rgba(31,41,55,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: isDarkMode ? '#000' : '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  titleContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  dhikrTitle: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    color: isDarkMode ? '#E5E7EB' : '#1F2937',
    textAlign: 'center',
    lineHeight: 34,
    paddingTop: 2,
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
  contentCard: {
    backgroundColor: isDarkMode ? '#1a2321' : '#F8F9FA',
    borderRadius: 20,
    padding: 24,
    marginHorizontal: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  arabicContainer: {
    alignItems: 'flex-end', // Align text to the right
    width: '100%',
  },
  // dhikrArabic style removed - now using ArabicText component
  dhikrTransliteration: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
    fontStyle: 'italic',
    lineHeight: 20,
    marginBottom: 16,
    paddingTop: 2,
  },
  dhikrTranslation: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#9CA3AF' : '#374151',
    lineHeight: 22,
    marginBottom: 20,
    paddingTop: 2,
  },
  virtueContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: isDarkMode ? '#059669' : '#059669',
  },
  dhikrVirtue: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#059669' : '#059669',
    marginLeft: 8,
    lineHeight: 18,
    flex: 1,
    paddingTop: 2,
  },
  counterCard: {
    backgroundColor: isDarkMode ? '#263238' : '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginHorizontal: 24,
    borderWidth: 1,
    borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    alignItems: 'center',
  },
  counterTitle: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
    color: isDarkMode ? '#E5E7EB' : '#1F2937',
    textAlign: 'center',
    marginBottom: 32,
  },
  progressContainer: {
    position: 'relative',
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  progressRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  progressBackground: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
    borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
  },
  progressFill: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
    borderColor: isDarkMode ? '#059669' : '#2E7D32',
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  counterButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: isDarkMode ? '#00b3b0' : '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: isDarkMode ? '#059669' : '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  counterButtonCompleted: {
    backgroundColor: isDarkMode ? '#00b3b0' : '#059669',
  },
  counterText: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    lineHeight: 24,
    paddingTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: isDarkMode ? '#263238' : '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
  },
  resetButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
    marginLeft: 8,
    lineHeight: 18,
    paddingTop: 2,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: isDarkMode ? '#059669' : '#2E7D32',
    borderRadius: 12,
    shadowColor: isDarkMode ? '#059669' : '#2E7D32',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  nextButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    color: '#FFFFFF',
    marginRight: 8,
    lineHeight: 18,
    paddingTop: 2,
  },
  completedMessage: {
    padding: 16,
    backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4',
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
  },
  completedText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#059669' : '#059669',
    textAlign: 'center',
    lineHeight: 18,
    paddingTop: 2,
  },
  fixedToolbar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: isDarkMode ? '#1a2321' : '#1a2321',
    paddingTop: 32,
    paddingBottom: 16,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  toolbarCircleWrapper: {
    position: 'absolute',
    top: -36,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 101,
  },
  toolbarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: isDarkMode ? '#059669' : '#13bfa6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: isDarkMode ? '#059669' : '#13bfa6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 12,
  },
  toolbarIconsRow: {
    position: 'absolute',
    bottom: 15,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 40,
    zIndex: 2,
  },
  toolbarIconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  stickyButtons: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
    paddingTop: Platform.OS === 'ios' ? 40 : 16,
    paddingBottom: 16,
    zIndex: 99,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
    paddingTop: 16,
  },
  categoryPill: {
    backgroundColor: isDarkMode ? '#263238' : '#E0F2F7',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: isDarkMode ? '#059669' : '#2E7D32',
  },
  categoryPillText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#059669' : '#2E7D32',
  },
  progressBarWrapper: {
    flex: 1,
    height: 8,
    backgroundColor: isDarkMode ? '#4B5563' : '#E5E7EB',
    borderRadius: 4,
    marginLeft: 16,
  },
  progressBarBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: '100%',
    backgroundColor: isDarkMode ? '#4B5563' : '#E5E7EB',
    borderRadius: 4,
  },
  progressBarFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: isDarkMode ? '#059669' : '#2E7D32',
    borderRadius: 4,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  countPill: {
    backgroundColor: isDarkMode ? '#263238' : '#E0F2F7',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: isDarkMode ? '#059669' : '#2E7D32',
  },
  countPillText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#059669' : '#2E7D32',
  },
  toolbarContainer: {
    position: 'relative',
    height: 95,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbarSvg: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    height: 100,
  },
  centralButtonWrapper: {
    position: 'absolute',
    top: -32, // Adjusted for deeper notch
    zIndex: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centralButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#00BFA5', // Teal color from your design
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  centralButtonText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  tickIconCentered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeAreaSpacer: {
    height: Platform.OS === 'ios' ? 24 : 0,
    width: '100%',
    backgroundColor: 'transparent',
  },
  toolbarSafeArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    width: '100%',
    height: 70,
    backgroundColor: 'transparent',
    zIndex: 1000,
  },
});