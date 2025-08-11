import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DhikrProgressManager from '../../utils/DhikrProgressManager'; // Unified progress logic
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  FadeInUp, 
  FadeInRight,
  Layout,
  withTiming,
  Easing
} from 'react-native-reanimated';
import { 
  Sun, 
  Moon, 
  Users, 
  Bed, 
  Heart, 
  Shield, 
  Calendar,
  Star,
  ChevronRight,
  Trophy,
  Medal,
  Settings,
  BookOpen,
} from 'lucide-react-native';
import { dhikrData } from '../../data/dhikrData';
import ArabicText from '@/components/ArabicText';
import { LinearGradient } from 'expo-linear-gradient';
import IOSWelcomePopup from '@/components/IOSWelcomePopup';
import LottieView from 'lottie-react-native';
import { useUser } from '../../contexts/UserContext';
import { useFocusEffect } from '@react-navigation/native';
import Mascot from '../../components/Mascot';
import AnimatedMascotEntry from '../../components/AnimatedMascotEntry';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const categoryIcons = {
  'morning': Sun,
  'evening': Moon,
  'after-salah': Users,
  'before-sleep': Bed,
  'daily-duas': Heart,
  'protection': Shield,
  'special-occasions': Calendar,
};

const categoryColors = {
  'morning': '#F3C415',
  'evening': '#5856D6',
  'after-salah': '#00b3b0',
  'before-sleep': '#AF52DE',
  'daily-duas': '#FF3B30',
  'protection': '#007AFF',
  'special-occasions': '#FF9500',
};

interface CategoryProgress {
  completed: number;
  total: number;
  percentage: number;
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

async function checkAndResetDailyProgress() {
  const today = new Date().toISOString().split('T')[0];
  const lastDate = await AsyncStorage.getItem('lastTodayCountDate');
  if (lastDate !== today) {
    await AsyncStorage.setItem('todayCount', '0');
    await AsyncStorage.setItem('lastTodayCountDate', today);
    // Reset all dhikr_progress and category_progress keys
    const keys = await AsyncStorage.getAllKeys();
    const dhikrProgressKeys = keys.filter(k => k.startsWith('dhikr_progress_'));
    const categoryProgressKeys = keys.filter(k => k.startsWith('category_progress_'));
    await AsyncStorage.multiRemove([...dhikrProgressKeys, ...categoryProgressKeys]);
  }
}

export default function HomeScreen() {
  const { user, isOnboarded, isLoading, isDarkMode } = useUser();
  const router = useRouter();
  const [userName, setUserName] = useState<string>('');
  const [dhikrOfDay, setDhikrOfDay] = useState<DhikrItem | null>(null);
  // Unified progress state
  const [categoryProgress, setCategoryProgress] = useState<{[key: string]: CategoryProgress}>({});
  const [todayCount, setTodayCount] = useState<number>(0);
  const [totalCompleted, setTotalCompleted] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  // ... keep other state
  const [greeting, setGreeting] = useState<string>('');
  const [xp, setXp] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [xpPercent, setXpPercent] = useState<number>(0);
  const [dailyGoal, setDailyGoal] = useState<number>(5);
  const [badges, setBadges] = useState<any[]>([]);
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const [hasCheckedWelcomePopup, setHasCheckedWelcomePopup] = useState(false);
  const [hasShownWelcomePopup, setHasShownWelcomePopup] = useState(false);
  const prevOnboarded = useRef(false);
  const [lastReadDhikr, setLastReadDhikr] = useState<DhikrItem | null>(null);
  const [lastReadCategoryId, setLastReadCategoryId] = useState<string | null>(null);
  const [lastReadCategory, setLastReadCategory] = useState<DhikrCategory | null>(null);
  const [categoryProgressPercent, setCategoryProgressPercent] = useState<number>(0);

  
  const cardScale = useSharedValue(1);


  // Early return with proper checks
  if (!dhikrData || typeof dhikrData !== 'object') {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Loading...</Text>
      </SafeAreaView>
    );
  }

  const categories = Object.entries(dhikrData as DhikrData);
  if (!categories || categories.length === 0) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>No categories found</Text>
      </SafeAreaView>
    );
  }

  // Unified progress hydration
  const initializeData = async () => {
    try {
      await checkAndResetDailyProgress();
      const progress = await DhikrProgressManager.getOverallProgress();
      setTodayCount(progress.todayCount);
      setTotalCompleted(progress.totalCompleted);
      setStreak(progress.streak);
      setCategoryProgress(progress.categoryProgress);
      // ... keep other state
      await loadLastRead();
      await setDailyDhikr();
      await setGreetingMessage();
      await checkWelcomePopup();
    } catch (error) {
      console.error('Error initializing data:', error);
    }
  };

  useEffect(() => {
    if (!isLoading && !isOnboarded) {
      router.replace('/'); // Redirect to onboarding
      return;
    }
    if (user) {
      setUserName(user.displayName);
      setDailyGoal(user.preferences.dailyTarget);
    }
    initializeData();
  }, [user, isOnboarded, isLoading]);

  // Refresh data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      (async () => {
        await checkAndResetDailyProgress();
        if (!isLoading && isOnboarded) {
          // Unified progress hydration on focus
          const progress = await DhikrProgressManager.getOverallProgress();
          setTodayCount(progress.todayCount);
          setTotalCompleted(progress.totalCompleted);
          setStreak(progress.streak);
          setCategoryProgress(progress.categoryProgress);
          await loadLastRead();
          await setGreetingMessage();
        }
      })();
    }, [isLoading, isOnboarded])
  );

  const setGreetingMessage = async () => {
    try {
      const hour = new Date().getHours();
      let greetingMessage = '';
      if (hour < 12) {
        greetingMessage = 'Good Morning';
      } else if (hour < 17) {
        greetingMessage = 'Good Afternoon';
      } else {
        greetingMessage = 'Good Evening';
      }
      setGreeting(greetingMessage);
    } catch (error) {
      console.error('Error setting greeting:', error);
    }
  };

  const setDailyDhikr = async () => {
    try {
      const allDhikr = Object.values(dhikrData as DhikrData).flatMap(category => category.items);
      if (allDhikr.length > 0) {
        const today = new Date().toDateString();
        const seed = today.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const randomIndex = seed % allDhikr.length;
        setDhikrOfDay(allDhikr[randomIndex]);
      }
    } catch (error) {
      console.error('Error setting daily dhikr:', error);
    }
  };

  const loadCategoryProgress = async () => {
    try {
      const progress: {[key: string]: CategoryProgress} = {};
      
      for (const [categoryId, category] of Object.entries(dhikrData as DhikrData)) {
        const categoryProgressKey = `category_progress_${categoryId}`;
        const savedProgress = await AsyncStorage.getItem(categoryProgressKey);
        
        if (savedProgress) {
          progress[categoryId] = JSON.parse(savedProgress);
        } else {
          // Calculate progress manually if not saved
          let completedCount = 0;
          for (const dhikr of category.items) {
            const dhikrProgressKey = `dhikr_progress_${dhikr.id}`;
            const dhikrProgress = await AsyncStorage.getItem(dhikrProgressKey);
            if (dhikrProgress) {
              const parsed = JSON.parse(dhikrProgress);
              if (parsed.completed) {
                completedCount++;
              }
            }
          }
          
          progress[categoryId] = {
            completed: completedCount,
            total: category.items.length,
            percentage: (completedCount / category.items.length) * 100
          };
        }
      }
      
      setCategoryProgress(progress);
    } catch (error) {
      console.error('Error loading category progress:', error);
    }
  };

  const loadGamification = async () => {
    try {
      const xpVal = parseInt(await AsyncStorage.getItem('xp') || '0', 10);
      const streakVal = parseInt(await AsyncStorage.getItem('streak') || '0', 10);
      const todayVal = parseInt(await AsyncStorage.getItem('todayCount') || '0', 10);
      
      // Use user's daily target from context if available, otherwise fallback to AsyncStorage
      let goalVal = user?.preferences?.dailyTarget || parseInt(await AsyncStorage.getItem('dailyGoal') || '5', 10);
      const badgesVal = JSON.parse(await AsyncStorage.getItem('badges') || '[]');
      
      const lvl = Math.floor(xpVal / 100) + 1;
      setXp(xpVal);
      setLevel(lvl);
      setXpPercent(xpVal % 100);
      setStreak(streakVal);
      setTodayCount(todayVal);
      setDailyGoal(goalVal);
      setBadges(badgesVal);
      
      // Check if daily goal was just completed
      await checkDailyGoalCompletion(todayVal, goalVal);
    } catch (error) {
      console.error('Error loading gamification data:', error);
    }
  };

  const checkDailyGoalCompletion = async (todayCount: number, dailyGoal: number) => {
    // This function is now only used for tracking, not for showing celebrations
    // Celebrations are handled in the individual dhikr screens
    try {
      // Just track the completion for analytics purposes
      if (todayCount >= dailyGoal && todayCount > 0) {
        console.log('Daily goal reached:', todayCount, '/', dailyGoal);
      }
    } catch (error) {
      console.error('Error checking daily goal completion:', error);
    }
  };

  const checkWelcomePopup = async () => {
    try {
      const hasShown = await AsyncStorage.getItem('has_shown_welcome_popup');
      if (!hasShown && isOnboarded) {
        // Wait 2 seconds after home screen loads, then show popup
        setTimeout(() => {
          setShowWelcomePopup(true);
        }, 2000);
      }
      setHasCheckedWelcomePopup(true);
    } catch (error) {
      console.error('Error checking welcome popup:', error);
      setHasCheckedWelcomePopup(true);
    }
  };

  // Only show popup immediately after onboarding, and only once
  useEffect(() => {
    const checkWelcomePopup = async () => {
      if (isOnboarded && !prevOnboarded.current) {
        // User just finished onboarding
        const hasShown = await AsyncStorage.getItem('has_shown_welcome_popup');
        if (!hasShown) {
          setShowWelcomePopup(true);
        }
        setHasCheckedWelcomePopup(true);
        setHasShownWelcomePopup(!!hasShown);
      } else if (isOnboarded) {
        // Existing user, never show popup
        setHasCheckedWelcomePopup(true);
        setHasShownWelcomePopup(true);
      } else {
        setHasCheckedWelcomePopup(true);
        setHasShownWelcomePopup(false);
      }
      prevOnboarded.current = isOnboarded;
    };
    checkWelcomePopup();
  }, [isOnboarded]);

  const handleWelcomePopupClose = async () => {
    setShowWelcomePopup(false);
    try {
      await AsyncStorage.setItem('has_shown_welcome_popup', 'true');
      setHasShownWelcomePopup(true);
    } catch (error) {
      console.error('Error saving welcome popup state:', error);
    }
  };

  const handleCategoryPress = (categoryId: string) => {
    router.push(`/category/${categoryId}`);
  };

  const handleDhikrOfDayPress = () => {
    if (dhikrOfDay && dhikrOfDay.id) {
      router.push(`/dhikr/${dhikrOfDay.id}`);
    }
  };

  // Load last read dhikr and category for continuation card
  const loadLastRead = async () => {
    try {
      const dhikrId = await AsyncStorage.getItem('last_read_dhikr');
      const categoryId = await AsyncStorage.getItem('last_read_category');
      if (dhikrId && categoryId && (dhikrData as DhikrData)[categoryId]) {
        const category = (dhikrData as DhikrData)[categoryId];
        setLastReadCategoryId(categoryId);
        setLastReadCategory(category);
        const dhikr = category.items.find((item: DhikrItem) => item.id === dhikrId);
        setLastReadDhikr(dhikr || null);
        // Calculate progress in this category
        const categoryProgressKey = `category_progress_${categoryId}`;
        const savedProgress = await AsyncStorage.getItem(categoryProgressKey);
        let percent = 0;
        if (savedProgress) {
          const progress = JSON.parse(savedProgress);
          percent = progress.percentage || 0;
        }
        setCategoryProgressPercent(percent);
      } else {
        setLastReadDhikr(null);
        setLastReadCategoryId(null);
        setLastReadCategory(null);
        setCategoryProgressPercent(0);
      }
    } catch (error) {
      setLastReadDhikr(null);
      setLastReadCategoryId(null);
      setLastReadCategory(null);
      setCategoryProgressPercent(0);
    }
  };

  // Find the next incomplete dhikr in the last read category
  const getNextIncompleteDhikr = async () => {
    if (!lastReadCategoryId || !(dhikrData as DhikrData)[lastReadCategoryId]) return null;
    const category = (dhikrData as DhikrData)[lastReadCategoryId];
    for (const item of category.items) {
      const progressKey = `dhikr_progress_${item.id}`;
      const progressStr = await AsyncStorage.getItem(progressKey);
      if (!progressStr) return item;
      const progress = JSON.parse(progressStr);
      if (!progress.completed) return item;
    }
    return null;
  };

  // Handler for continue button
  // Unified progress update on continue
  const handleContinue = async () => {
    const nextDhikr = await getNextIncompleteDhikr();
    if (nextDhikr && lastReadCategoryId) {
      await DhikrProgressManager.incrementDhikr(nextDhikr.id, lastReadCategoryId);
      // Rehydrate progress after increment
      const progress = await DhikrProgressManager.getOverallProgress();
      setTodayCount(progress.todayCount);
      setTotalCompleted(progress.totalCompleted);
      setStreak(progress.streak);
      setCategoryProgress(progress.categoryProgress);
      router.push(`/dhikr/${nextDhikr.id}`);
    } else if (lastReadDhikr && lastReadCategoryId) {
      await DhikrProgressManager.incrementDhikr(lastReadDhikr.id, lastReadCategoryId);
      const progress = await DhikrProgressManager.getOverallProgress();
      setTodayCount(progress.todayCount);
      setTotalCompleted(progress.totalCompleted);
      setStreak(progress.streak);
      setCategoryProgress(progress.categoryProgress);
      router.push(`/dhikr/${lastReadDhikr.id}`);
    }
  };

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  const styles = getStyles(isDarkMode);

  return (
    <SafeAreaView style={styles.container}>
      {/* Settings button in top right corner */}
      <View style={{ position: 'absolute', top: 56, right: 16, zIndex: 100 }} pointerEvents="box-none">
        <TouchableOpacity onPress={() => router.push('/settings')} style={{ padding: 8 }}>
          <Settings size={28} color="#ffffff" />
        </TouchableOpacity>
      </View>
      {/* Main content */}
      <View style={{ position: 'relative' }}>
        {/* (This inner View is now only for layout, not mascot) */}
      </View>
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Debug: Reset Dhikr Button */}
        <TouchableOpacity
          style={{ margin: 24, marginBottom: 0, backgroundColor: '#2DD4BF', borderRadius: 12, padding: 12, alignItems: 'center' }}
          onPress={async () => {
            await DhikrProgressManager.resetAllProgress();
            const progress = await DhikrProgressManager.getOverallProgress();
            setTodayCount(progress.todayCount);
            setTotalCompleted(progress.totalCompleted);
            setStreak(progress.streak);
            setCategoryProgress(progress.categoryProgress);
          }}
        >
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Reset Dhikr</Text>
        </TouchableOpacity>
        {/* Header */}
        <Animated.View 
          entering={FadeInUp.delay(200).duration(600)}
          style={styles.header}
        >
          <Text style={styles.greetingGlow}>{greeting}</Text>
          <Text style={styles.welcomeTextGlow}>
            Assalamualaikum, {user?.displayName || ''}!
          </Text>
        </Animated.View>

        {/* Dhikr of the Day / Continuation Card */}
        <>
        {todayCount === 0 && dhikrOfDay ? (
          <Animated.View 
            entering={FadeInUp.delay(400).duration(600)}
            style={[styles.dailyDhikrContainer, { position: 'relative' }]}
          >
            {/* Enhanced multi-layer dark teal glow */}
            {[
              { color: '#0D4F4F', opacity: 0.4, blur: 32, offset: 12 },
              { color: '#1A6B6B', opacity: 0.3, blur: 24, offset: 8 },
              { color: '#267373', opacity: 0.25, blur: 16, offset: 4 },
              { color: '#358585', opacity: 0.2, blur: 8, offset: 2 },
            ].map(({ color, opacity, blur, offset }, idx) => (
                <View
                  key={`glow-${idx}`}
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: -offset,
                    left: -offset,
                    right: -offset,
                    bottom: -offset,
                    borderRadius: 24 + offset,
                    shadowColor: color,
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: opacity,
                    shadowRadius: blur,
                    elevation: 8 + idx * 2,
                    zIndex: 0,
                  }}
                />
              ))}
              
              <TouchableOpacity 
                style={[
                  styles.continuationCard,
                  {
                    position: 'relative',
                    zIndex: 1,
                    shadowColor: 'transparent',
                    shadowOpacity: 0,
                    shadowRadius: 0,
                    elevation: 0,
                  }
                ]}
                onPress={handleDhikrOfDayPress}
                activeOpacity={0.95}
              >
                {/* Subtle gradient overlay for depth */}
                <LinearGradient
                  colors={isDarkMode 
                    ? ['rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']
                    : ['rgba(0,122,255,0.02)', 'rgba(0,122,255,0.01)']
                  }
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    borderRadius: 20,
                  }}
                />
                
                {/* Header with improved icon and typography */}
                <View style={styles.continuationHeader}>
                  <View style={styles.continuationIconContainer}>
                    <View style={styles.continuationIconInner}>
                      <BookOpen size={18} color="#2DD4BF" strokeWidth={2.5} />
                    </View>
                  </View>
                  <Text style={styles.continuationTitle}>Dhikr of the Day</Text>
                  <View style={styles.streakBadge}>
                    <Text style={styles.streakText}>{Math.round(categoryProgressPercent)}%</Text>
                  </View>
                </View>

                {/* Dhikr title with better spacing */}
                <Text style={styles.continuationDhikrTitle}>
                  {dhikrOfDay.title}
                </Text>

                {/* Category badge with improved design */}
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>{lastReadCategory ? lastReadCategory.title : ''}</Text>
                </View>

                {/* Enhanced progress bar */}
                <View style={styles.progressSection}>
                  <View style={styles.enhancedProgressBar}>
                    <View style={styles.progressTrack} />
                    <Animated.View 
                      style={[
                        styles.progressFillEnhanced, 
                        { width: `${categoryProgressPercent}%` }
                      ]} 
                    />
                    {/* Progress indicator dot */}
                    <View 
                      style={[
                        styles.progressDot,
                        { left: `${Math.min(categoryProgressPercent, 95)}%` }
                      ]} 
                    />
                  </View>
                  <Text style={styles.progressLabel}>
                    {Math.round(categoryProgressPercent)}% completed
                  </Text>
                </View>

                {/* CTA Button with Duolingo-inspired design */}
                <TouchableOpacity
                  onPress={handleDhikrOfDayPress}
                  activeOpacity={0.88}
                  style={styles.continuationButton}
                >
                  <LinearGradient
                    colors={['#2DD4BF', '#34808b']}
                    style={styles.buttonGradient}
                  >
                    <Text style={styles.buttonText}>Read Now</Text>
                    <ChevronRight size={16} color="#FFF" strokeWidth={3} />
                  </LinearGradient>
                </TouchableOpacity>
              </TouchableOpacity>
            </Animated.View>
        ) : null}
        {todayCount > 0 && lastReadDhikr && lastReadCategory ? (
          <Animated.View 
            entering={FadeInUp.delay(400).duration(600)}
            style={[styles.dailyDhikrContainer, { position: 'relative' }]}
          >
            {/* Enhanced multi-layer dark teal glow */}
            {[
              { color: '#0D4F4F', opacity: 0.4, blur: 32, offset: 12 },
              { color: '#1A6B6B', opacity: 0.3, blur: 24, offset: 8 },
              { color: '#267373', opacity: 0.25, blur: 16, offset: 4 },
              { color: '#358585', opacity: 0.2, blur: 8, offset: 2 },
            ].map(({ color, opacity, blur, offset }, idx) => (
              <View
                key={`glow-${idx}`}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: -offset,
                  left: -offset,
                  right: -offset,
                  bottom: -offset,
                  borderRadius: 24 + offset,
                  shadowColor: color,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: opacity,
                  shadowRadius: blur,
                  elevation: 8 + idx * 2,
                  zIndex: 0,
                }}
              />
            ))}
            <TouchableOpacity 
              style={[
                styles.continuationCard,
                {
                  position: 'relative',
                  zIndex: 1,
                  shadowColor: 'transparent',
                  shadowOpacity: 0,
                  shadowRadius: 0,
                  elevation: 0,
                }
              ]}
              onPress={handleContinue}
              activeOpacity={0.95}
            >
              {/* Subtle gradient overlay for depth */}
              <LinearGradient
                colors={isDarkMode 
                  ? ['rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']
                  : ['rgba(0,122,255,0.02)', 'rgba(0,122,255,0.01)']
                }
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  borderRadius: 20,
                }}
              />
              {/* Header with improved icon and typography */}
              <View style={styles.continuationHeader}>
                <View style={styles.continuationIconContainer}>
                  <View style={styles.continuationIconInner}>
                    <BookOpen size={18} color="#2DD4BF" strokeWidth={2.5} />
                  </View>
                </View>
                <Text style={styles.continuationTitle}>Continue Reading</Text>
                <View style={styles.streakBadge}>
                  <Text style={styles.streakText}>{Math.round(categoryProgressPercent)}%</Text>
                </View>
              </View>
              {/* Dhikr title with better spacing */}
              <Text style={styles.continuationDhikrTitle}>
                {lastReadDhikr ? lastReadDhikr.title : ''}
              </Text>
              {/* Category badge with improved design */}
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryBadgeText}>{lastReadCategory ? lastReadCategory.title : ''}</Text>
              </View>
              {/* Enhanced progress bar */}
              <View style={styles.progressSection}>
                <View style={styles.enhancedProgressBar}>
                  <View style={styles.progressTrack} />
                  <Animated.View 
                    style={[
                      styles.progressFillEnhanced, 
                      { width: `${categoryProgressPercent}%` }
                    ]} 
                  />
                  {/* Progress indicator dot */}
                  <View 
                    style={[
                      styles.progressDot,
                      { left: `${Math.min(categoryProgressPercent, 95)}%` }
                    ]} 
                  />
                </View>
                <Text style={styles.progressLabel}>
                  {Math.round(categoryProgressPercent)}% completed
                </Text>
              </View>
              {/* CTA Button with Duolingo-inspired design */}
              <TouchableOpacity
                onPress={handleContinue}
                activeOpacity={0.88}
                style={styles.continuationButton}
              >
                <LinearGradient
                  colors={['#2DD4BF', '#34808b']}
                  style={styles.buttonGradient}
                >
                  <Text style={styles.buttonText}>Continue</Text>
                  <ChevronRight size={16} color="#FFF" strokeWidth={3} />
                </LinearGradient>
              </TouchableOpacity>
            </TouchableOpacity>
          </Animated.View>
        ) : null}
        </>

        {/* Categories */}
        <Animated.View 
          entering={FadeInUp.delay(600).duration(600)}
          style={styles.categoriesContainer}
        >
          <Text style={styles.sectionTitleGlow}>Dhikr Categories</Text>
          <View style={styles.categoriesGrid}>
            {categories.map(([categoryId, category]: [string, DhikrCategory], index) => {
              const IconComponent = categoryIcons[categoryId as keyof typeof categoryIcons];
              const iconColor = categoryColors[categoryId as keyof typeof categoryColors];
              const progress = categoryProgress[categoryId];
              const percentage = progress?.percentage || 0;
              
              // Safety check for IconComponent
              if (!IconComponent) {
                return null;
              }

              return (
                <Animated.View
                  key={categoryId}
                  entering={FadeInRight.delay(700 + index * 100).duration(500)}
                  layout={Layout.springify()}
                  style={styles.glowCard}
                >
                  <TouchableOpacity
                    style={styles.categoryCard}
                    onPress={() => handleCategoryPress(categoryId)}
                    activeOpacity={0.95}
                  >
                    <View style={styles.categoryContent}>
                      <View style={[styles.categoryIcon, { backgroundColor: `${iconColor}15` }]}>
                        <IconComponent size={24} color={iconColor} />
                      </View>
                      <View style={styles.categoryInfo}>
                        <Text style={styles.categoryTitle}>{category.title || 'Untitled'}</Text>
                        <Text style={styles.categorySubtitle}>
                          {category.items?.length || 0} authentic dhikr for the {categoryId.replace('-', ' ')}
                        </Text>
                        <View style={styles.progressContainer}>
                          <View style={styles.progressBar}>
                            <View 
                              style={[
                                styles.progressFill, 
                                { 
                                  width: `${percentage}%`,
                                  backgroundColor: iconColor
                                }
                              ]} 
                            />
                          </View>
                          <Text style={[styles.progressText, { color: iconColor }]}>
                            {Math.round(percentage)}%
                          </Text>
                        </View>
                      </View>
                      <ChevronRight size={20} color="#C7C7CC" />
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function getStyles(isDarkMode: boolean) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDarkMode ? '#181A20' : '#F2F2F7',

    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 100,
    },
    header: {
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 24,
    },
    greetingGlow: {
      fontSize: 17,
      fontFamily: 'Inter-Regular',
      color: isDarkMode ? '#B0B0B0' : '#8E8E93',
      marginBottom: 4,
      lineHeight: 22,
      paddingTop: 2,
      textShadowColor: isDarkMode ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.7)',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 8,
    },
    welcomeTextGlow: {
      fontSize: 34,
      fontFamily: 'Inter-Bold',
      color: isDarkMode ? '#FFF' : '#000',
      lineHeight: 41,
      paddingTop: 2,
      textShadowColor: isDarkMode ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.7)',
      textShadowOffset: { width: 0, height: 4 },
      textShadowRadius: 12,
    },
    sectionTitleGlow: {
      fontSize: 28,
      fontFamily: 'Inter-Bold',
      color: isDarkMode ? '#FFF' : '#000',
      marginBottom: 20,
      textShadowColor: isDarkMode ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.7)',
      textShadowOffset: { width: 0, height: 4 },
      textShadowRadius: 12,
    },
    glowCard: {
      shadowColor: isDarkMode ? '#000' : '#A78BFA',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.18,
      shadowRadius: 24,
      elevation: 8,
    },
    dailyDhikrContainer: {
      paddingHorizontal: 20,
      marginBottom: 32,
    },
    dailyDhikrCard: {
      backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
      borderRadius: 16,
      padding: 20,
      shadowColor: '#FFD700',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.2,
      shadowRadius: 15,
      elevation: 5,
    },
    dailyDhikrHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    starContainer: {
      marginRight: 8,
    },
    dailyDhikrTitle: {
      fontSize: 15,
      fontFamily: 'Inter-SemiBold',
      color: isDarkMode ? '#FFD580' : '#FF9500',
    },
    dailyDhikrName: {
      fontSize: 20,
      fontFamily: 'Inter-Bold',
      color: isDarkMode ? '#FFF' : '#000',
      marginBottom: 12,
    },
    dailyDhikrTranslation: {
      fontSize: 15,
      fontFamily: 'Inter-Regular',
      color: isDarkMode ? '#B0B0B0' : '#8E8E93',
      lineHeight: 20,
      paddingTop: 2,
    },
    categoriesContainer: {
      paddingHorizontal: 20,
    },
    sectionTitle: {
      fontSize: 28,
      fontFamily: 'Inter-Bold',
      color: isDarkMode ? '#FFF' : '#000',
      marginBottom: 20,
    },
    categoriesGrid: {
      gap: 12,
    },
    categoryCard: {
      backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
      borderRadius: 16,
      padding: 16,
      shadowColor: isDarkMode ? '#000' : '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
    },
    categoryContent: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    categoryIcon: {
      width: 48,
      height: 48,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    categoryInfo: {
      flex: 1,
    },
    categoryTitle: {
      fontSize: 20,
      fontFamily: 'Inter-Bold',
      color: isDarkMode ? '#FFF' : '#000',
      marginBottom: 4,
      lineHeight: 24,
      paddingTop: 2,
    },
    categorySubtitle: {
      fontSize: 15,
      fontFamily: 'Inter-Regular',
      color: isDarkMode ? '#B0B0B0' : '#8E8E93',
      lineHeight: 20,
      marginBottom: 12,
      paddingTop: 2,
    },
    progressContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    progressBar: {
      flex: 1,
      height: 4,
      backgroundColor: isDarkMode ? '#353945' : '#E5E5EA',
      borderRadius: 2,
      marginRight: 12,
    },
    progressFill: {
      height: '100%',
      borderRadius: 2,
    },
    progressText: {
      fontSize: 15,
      fontFamily: 'Inter-SemiBold',
      color: isDarkMode ? '#FFD580' : '#8E8E93',
      minWidth: 32,
      lineHeight: 20,
      paddingTop: 2,
    },
continuationCard: {
  backgroundColor: isDarkMode ? '#1C1F26' : '#FFFFFF',
  borderRadius: 20,
  padding: 24,
  position: 'relative',
  overflow: 'hidden',
  borderWidth: isDarkMode ? 0.5 : 0,
  borderColor: isDarkMode ? 'rgba(45, 212, 191, 0.1)' : 'transparent',
},

continuationHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  marginBottom: 16,
  justifyContent: 'space-between',
},

continuationIconContainer: {
  width: 36,
  height: 36,
  borderRadius: 18,
  backgroundColor: isDarkMode ? '#1C1F26' : '#FFFFFF',
  justifyContent: 'center',
  alignItems: 'center',
  borderWidth: 1,
  borderColor: isDarkMode ? 'rgba(45, 212, 191, 0.2)' : 'rgba(45, 212, 191, 0.12)',
},

continuationIconInner: {
  width: 28,
  height: 28,
  borderRadius: 14,
  backgroundColor: isDarkMode ? '#1C1F26' : '#FFFFFF',
  justifyContent: 'center',
  alignItems: 'center',
},

continuationTitle: {
  fontSize: 16,
  fontFamily: 'Inter-SemiBold',
  color: isDarkMode ? '#2DD4BF' : '#14B8A6',
  flex: 1,
  marginLeft: 12,
  letterSpacing: -0.2,
},

streakBadge: {
  backgroundColor: isDarkMode ? 'rgba(45, 212, 191, 0.15)' : 'rgba(45, 212, 191, 0.1)',
  borderRadius: 12,
  paddingHorizontal: 8,
  paddingVertical: 4,
  borderWidth: 1,
  borderColor: isDarkMode ? 'rgba(45, 212, 191, 0.25)' : 'rgba(45, 212, 191, 0.15)',
},

streakText: {
  fontSize: 12,
  fontFamily: 'Inter-Bold',
  color: '#2DD4BF',
  letterSpacing: -0.1,
},

continuationDhikrTitle: {
  fontSize: 22,
  fontFamily: 'Inter-Bold',
  color: isDarkMode ? '#FFFFFF' : '#1F2937',
  marginBottom: 12,
  lineHeight: 28,
  letterSpacing: -0.3,
},

categoryBadge: {
  alignSelf: 'flex-start',
  backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.06)' : 'rgba(99, 102, 241, 0.06)',
  borderRadius: 16,
  paddingHorizontal: 12,
  paddingVertical: 6,
  marginBottom: 20,
  borderWidth: 1,
  borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(99, 102, 241, 0.08)',
},

categoryBadgeText: {
  fontSize: 13,
  fontFamily: 'Inter-Medium',
  color: isDarkMode ? '#E5E7EB' : '#6366F1',
  letterSpacing: -0.1,
},

progressSection: {
  marginBottom: 24,
},

enhancedProgressBar: {
  height: 8,
  position: 'relative',
  marginBottom: 8,
  borderRadius: 4,
  overflow: 'hidden',
},

progressTrack: {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: isDarkMode ? '#2A2D36' : '#F1F5F9',
  borderRadius: 4,
},

progressFillEnhanced: {
  position: 'absolute',
  top: 0,
  left: 0,
  bottom: 0,
  backgroundColor: '#2DD4BF',
  borderRadius: 4,
  shadowColor: '#2DD4BF',
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.3,
  shadowRadius: 4,
},

progressDot: {
  position: 'absolute',
  top: -2,
  width: 12,
  height: 12,
  borderRadius: 6,
  backgroundColor: '#2DD4BF',
  borderWidth: 2,
  borderColor: isDarkMode ? '#1C1F26' : '#FFFFFF',
  shadowColor: '#2DD4BF',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.3,
  shadowRadius: 4,
  transform: [{ translateX: -6 }],
},

progressLabel: {
  fontSize: 13,
  fontFamily: 'Inter-Medium',
  color: isDarkMode ? '#9CA3AF' : '#64748B',
  letterSpacing: -0.1,
},

continuationButton: {
  borderRadius: 16,
  overflow: 'hidden',
  shadowColor: '#2DD4BF',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.2,
  shadowRadius: 12,
  elevation: 6,
},

buttonGradient: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: 16,
  paddingHorizontal: 24,
  gap: 8,
},

buttonText: {
  fontSize: 16,
  fontFamily: 'Inter-Bold',
  color: '#FFFFFF',
  letterSpacing: -0.2,
},
  });
}