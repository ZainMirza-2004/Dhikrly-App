import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DhikrProgressManager from '../../utils/DhikrProgressManager'; // Unified progress logic
import Animated, { FadeInUp, FadeInRight, Layout, Easing } from 'react-native-reanimated';
import { TrendingUp, Calendar, Target, Award, Flame, BookOpen, ChevronRight, RotateCcw } from 'lucide-react-native';
import { dhikrData } from '../../data/dhikrData';
import { useUser } from '../../contexts/UserContext';
import { useFocusEffect } from '@react-navigation/native';
import DhikrCard from '../../components/DhikrCard';
import DhikrCardPopup from '../../components/DhikrCardPopup';

interface CategoryProgress {
  completed: number;
  total: number;
  percentage: number;
}

interface OverallProgress {
  [key: string]: CategoryProgress;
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

const confettiColors = [
  '#FFD700', '#FF6B35', '#2E7D32', '#00B8D9', '#FF4081', '#FFEB3B', '#A259F7', '#F9A602', '#F48FB1', '#81C784'
];
const CONFETTI_COUNT = 18;
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

function getRandomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const ConfettiBurst = ({ show }: { show: boolean }) => {
  const confetti = Array.from({ length: CONFETTI_COUNT }).map((_, i) => {
    const left = getRandomInt(40, SCREEN_WIDTH - 40);
    const size = getRandomInt(10, 18);
    const color = confettiColors[getRandomInt(0, confettiColors.length - 1)];
    const rotate = getRandomInt(-30, 30);
    const duration = getRandomInt(1200, 1800);
    const delay = getRandomInt(0, 300);
    return { left, size, color, rotate, duration, delay, key: i };
  });

  return (
    <>
      {show && confetti.map(({ left, size, color, rotate, duration, delay, key }) => (
        <Animated.View
          key={key}
          entering={FadeInUp.delay(delay).duration(duration).easing(Easing.out(Easing.exp))}
          style={{
            position: 'absolute',
            left,
            top: getRandomInt(SCREEN_HEIGHT * 0.25, SCREEN_HEIGHT * 0.45),
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity: 0.85,
            transform: [
              { rotate: `${rotate}deg` },
              { scale: 1.1 }
            ],
            shadowColor: color,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.3,
            shadowRadius: 4,
          }}
        />
      ))}
    </>
  );
};

// Session flag to track if DhikrCard has been shown this session
let hasShownDhikrCardThisSession = false;
let hasShownDhikrCardPopupThisSession = false;

export default function ProgressScreen() {
  const { user, isOnboarded, isLoading, isDarkMode } = useUser();
  const router = useRouter();
  // Unified progress state
  const [streak, setStreak] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [totalCompleted, setTotalCompleted] = useState(0);
  const [daysActive, setDaysActive] = useState(0);
  const [categoryProgress, setCategoryProgress] = useState<OverallProgress>({});
  const [weeklyProgress, setWeeklyProgress] = useState<Array<{date: string, count: number}>>([]);

  // Load weekly progress on mount/focus
  useEffect(() => {
    const loadWeekly = async () => {
      const data = await DhikrProgressManager.getWeeklyProgress();
      setWeeklyProgress(data);
    };
    loadWeekly();
  }, []);
  const [badges, setBadges] = useState<{icon: string, title: string}[]>([]);
  const [lastActiveDate, setLastActiveDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isLoadingProgress, setIsLoadingProgress] = useState(true);
  const [showDhikrCard, setShowDhikrCard] = useState(false);
  const [showDhikrCardPopup, setShowDhikrCardPopup] = useState(false);

  // Badge criteria config
  const badgeCriteria = [
    { streak: 3, icon: '🥉', title: "Beginner's Iman" },
    { streak: 7, icon: '🥈', title: 'Steadfast Soul' },
    { streak: 15, icon: '🥇', title: 'Golden Consistency' },
    { streak: 30, icon: '💎', title: 'Diamond Devotion' },
  ];

  // Streak check logic
  const streakCheck = async (activityDate?: string) => {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    let lastDate = activityDate || lastActiveDate;

    let newStreak = streak;
    if (lastDate === yesterdayStr) {
      newStreak = streak + 1;
    } else if (lastDate !== today) {
      newStreak = 1;
    }
    setStreak(newStreak);
    setLastActiveDate(today);
    await AsyncStorage.setItem('lastActiveDate', today);
    await AsyncStorage.setItem('streak', newStreak.toString());
    checkBadgeAwards(newStreak);
  };

  // Badge award logic
  const checkBadgeAwards = async (currentStreak: number) => {
    const currentBadgeTitles = badges.map(b => b.title);
    const newBadges = badgeCriteria.filter(
      c => currentStreak >= c.streak && !currentBadgeTitles.includes(c.title)
    ).map(c => ({ icon: c.icon, title: c.title }));
    if (newBadges.length > 0) {
      const updatedBadges = [...badges, ...newBadges];
      setBadges(updatedBadges);
      await AsyncStorage.setItem('badges', JSON.stringify(updatedBadges));
    }
  };

  // Optimized data loading
  const loadProgress = async () => {
    setIsLoadingProgress(true);
    try {
      const [streakData, todayData, weeklyData, totalData, lastActive, badgesVal, daysActiveData] = await Promise.all([
        AsyncStorage.getItem('streak'),
        AsyncStorage.getItem('todayCount'),
        AsyncStorage.getItem('weeklyProgress'),
        AsyncStorage.getItem('totalCompleted'),
        AsyncStorage.getItem('lastActiveDate'),
        AsyncStorage.getItem('badges'),
        AsyncStorage.getItem('daysActive'),
      ]);
      

      
      setStreak(parseInt(streakData || '0'));
      setTodayCount(parseInt(todayData || '0'));
      setIsLoadingProgress(false);
    } catch (error) {
      setIsLoadingProgress(false);
      console.error('Error loading progress:', error);
    }
  };

  // Celebration animation effect
  useEffect(() => {
    if (todayCount > 0 && todayCount % 10 === 0) {
      setShowCelebration(true);
      const timer = setTimeout(() => setShowCelebration(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [todayCount]);

  // On mount, load progress and check streak
  useEffect(() => {
    if (!isLoading && !isOnboarded) {
      router.replace('/'); // Redirect to onboarding
      return;
    }
    loadProgress();
  }, [user, isOnboarded, isLoading]);

  // Show DhikrCard only once per session, 2.5s after first mount
  useEffect(() => {
    if (!hasShownDhikrCardThisSession) {
      const timer = setTimeout(() => {
        setShowDhikrCard(true);
        hasShownDhikrCardThisSession = true;
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, []);

  // Show DhikrCardPopup only once per session, 2.5s after first mount
  useEffect(() => {
    if (!hasShownDhikrCardPopupThisSession) {
      const timer = setTimeout(() => {
        setShowDhikrCardPopup(true);
        hasShownDhikrCardPopupThisSession = true;
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, []);

  // Unified progress logic: all progress state is hydrated from DhikrProgressManager
  // Refresh data when screen comes into focus
  // Unified progress logic: all progress state is hydrated from DhikrProgressManager
  useFocusEffect(
    React.useCallback(() => {
      let isActive = true;
      // Only hydrate from unified manager
      const hydrateProgress = async () => {
        if (!isLoading && isOnboarded) {
          const progress = await DhikrProgressManager.getOverallProgress();
          if (isActive) {
            setTodayCount(progress.todayCount);
            setTotalCompleted(progress.totalCompleted);
            setStreak(progress.streak);
            setDaysActive(progress.daysActive);
            setCategoryProgress(progress.categoryProgress);
            // Also hydrate weekly progress
            const weekly = await DhikrProgressManager.getWeeklyProgress();
            setWeeklyProgress(weekly);
          }
        }
      };
      hydrateProgress();
      return () => { isActive = false; };
    }, [isLoading, isOnboarded])
  );

  const getStreakMessage = () => {
    if (streak === 0) return "Start your dhikr journey today!";
    if (streak === 1) return "Great start! Keep going!";
    if (streak < 7) return "Building a habit! Well done!";
    if (streak < 30) return "Amazing consistency!";
    return "Mashallah! You're on fire!";
  };

  const handleCategoryPress = (categoryId: string) => {
    router.push(`/category/${categoryId}`);
  };

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const handleViewAllBadges = () => {
    // TODO: Implement navigation to badges screen or modal
  };

  const handleResetTodayCount = async () => {
    await AsyncStorage.setItem('todayCount', '0');
    setTodayCount(0);
    loadProgress();
  };



  const styles = getStyles(isDarkMode);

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
          <Text style={styles.title}>Your Progress</Text>
          <Text style={styles.subtitle}>
            Track your spiritual journey and consistency
          </Text>
        </Animated.View>

        {/* Debug: Reset Dhikr Button */}
        <TouchableOpacity
          style={{ margin: 24, marginBottom: 0, backgroundColor: '#2DD4BF', borderRadius: 12, padding: 12, alignItems: 'center' }}
          onPress={async () => {
            await DhikrProgressManager.resetAllProgress();
            const progress = await DhikrProgressManager.getOverallProgress();
            setTodayCount(progress.todayCount);
            setTotalCompleted(progress.totalCompleted);
            setStreak(progress.streak);
            setDaysActive(progress.daysActive);
            setCategoryProgress(progress.categoryProgress);
            const weekly = await DhikrProgressManager.getWeeklyProgress();
            setWeeklyProgress(weekly);
          }}
        >
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Reset Dhikr</Text>
        </TouchableOpacity>

        {/* This Week Section */}
        <View style={{ margin: 24, marginBottom: 0 }}>
          <Text style={{ fontSize: 18, fontFamily: 'Inter-Bold', color: isDarkMode ? '#FFF' : '#1F2937', marginBottom: 12 }}>
            This Week
          </Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 80 }}>
            {weeklyProgress.map(({ date, count }, idx) => {
              const day = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
              return (
                <View key={date} style={{ alignItems: 'center', flex: 1 }}>
                  <View style={{
                    width: 20,
                    height: Math.max(8, Math.min(60, count * 10)), // bar height
                    backgroundColor: count > 0 ? '#2DD4BF' : (isDarkMode ? '#353945' : '#E5E7EB'),
                    borderRadius: 10,
                    marginBottom: 8,
                  }} />
                  <Text style={{ fontSize: 12, color: isDarkMode ? '#B0B0B0' : '#6B7280', fontFamily: 'Inter-Medium' }}>{day}</Text>
                  <Text style={{ fontSize: 12, color: isDarkMode ? '#FFD580' : '#00b3b0', fontFamily: 'Inter-Bold' }}>{count}</Text>
                </View>
              );
            })}
          </View>
        </View>
        {/* DhikrCardPopup is now a modal, not inline */}

        {/* Streak Card */}
        <Animated.View 
          entering={FadeInUp.delay(400).duration(600)}
          style={styles.streakCard}
        >
          <View style={styles.streakHeader}>
            <View style={styles.streakIcon}>
              <Flame size={32} color="#FF6B35" />
            </View>
            <View style={styles.streakContent}>
              <Text style={styles.streakNumber}>{streak}</Text>
              <Text style={styles.streakLabel}>Day Streak</Text>
            </View>
          </View>
          <Text style={styles.streakMessage}>{getStreakMessage()}</Text>
        </Animated.View>

        {/* Daily Progress */}
        <Animated.View 
          entering={FadeInRight.delay(600).duration(600)}
          style={styles.dailyProgressCard}
        >
          <View style={styles.cardHeader}>
            <Target size={24} color="#00b3b0" />
            <Text style={styles.cardTitle}>Daily Progress</Text>
            <TouchableOpacity onPress={handleResetTodayCount} style={{marginLeft: 8}}>
              <RotateCcw size={20} color={isDarkMode ? '#FFF' : '#00b3b0'} />
            </TouchableOpacity>
          </View>
          <View style={styles.dailyProgressInfo}>
            <Text style={styles.dailyProgressCount}>
              {todayCount} / {user?.preferences?.dailyTarget || 10} dhikr
            </Text>
          </View>
          <View style={styles.dailyProgressBarContainer}>
            <View style={styles.dailyProgressBarBackground}>
              <View 
                style={[
                  styles.dailyProgressBarFill,
                  { 
                    width: `${Math.min((todayCount / (user?.preferences?.dailyTarget || 10)) * 100, 100)}%`,
                    backgroundColor: todayCount >= (user?.preferences?.dailyTarget || 10) ? '#00b3b0' : '#00b3b0'
                  }
                ]} 
              />
            </View>
          </View>
        </Animated.View>

        {/* Weekly Overview */}
        <Animated.View 
          entering={FadeInRight.delay(800).duration(600)}
          style={styles.weeklyCard}
        >
          <View style={styles.cardHeader}>
            <Calendar size={24} color="#00b3b0" />
            <Text style={styles.cardTitle}>This Week</Text>
          </View>
          <View style={styles.weeklyChart}>
  {weeklyProgress.map(({ date, count }) => {
    const d = new Date(date);
    const day = d.toLocaleDateString('en-US', { weekday: 'short' });
    const maxHeight = 100; // px
    const heightPx = Math.max(8, Math.min(maxHeight, count * 10));
    return (
      <View key={date} style={styles.dayColumn}>
        <View style={styles.dayBar}>
          <View 
            style={[
              styles.dayBarFill, 
              { height: heightPx, backgroundColor: count > 0 ? '#2DD4BF' : (isDarkMode ? '#353945' : '#E5E7EB') }
            ]} 
          />
        </View>
        <Text style={styles.dayLabel}>{day}</Text>
        <Text style={{ fontSize: 12, color: isDarkMode ? '#FFD580' : '#00b3b0', fontFamily: 'Inter-Bold' }}>{count}</Text>
      </View>
    );
  })}
</View>
        </Animated.View>

        {/* Category Progress */}
        <Animated.View 
          entering={FadeInRight.delay(1000).duration(600)}
          style={styles.categoryCard}
        >
          <View style={styles.cardHeader}>
            <BookOpen size={24} color="#00b3b0" />
            <Text style={styles.cardTitle}>Category Progress</Text>
          </View>
          <View style={styles.categoryList}>
            {Object.entries(dhikrData).map(([categoryId, category], index) => {
              const progress = categoryProgress[categoryId];
              const percentage = progress?.percentage || 0;
              
              return (
                <Animated.View
                  key={categoryId}
                  entering={FadeInRight.delay(1100 + index * 100).duration(500)}
                  layout={Layout.springify()}
                >
                  <TouchableOpacity
                    style={styles.categoryItem}
                    onPress={() => handleCategoryPress(categoryId)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.categoryInfo}>
                      <Text style={styles.categoryName}>{category.title}</Text>
                      <Text style={styles.categoryStats}>
                        {progress?.completed || 0} of {progress?.total || category.items.length} completed
                      </Text>
                    </View>
                    <View style={styles.categoryProgress}>
                      <View style={styles.categoryProgressBar}>
                        <View 
                          style={[
                            styles.categoryProgressFill, 
                            { width: `${percentage}%` }
                          ]} 
                        />
                      </View>
                      <Text style={styles.categoryPercentage}>
                        {Math.round(percentage)}%
                      </Text>
                      <ChevronRight size={16} color="#9CA3AF" />
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        </Animated.View>

        {/* Total Statistics */}
        <Animated.View 
          entering={FadeInRight.delay(1200).duration(600)}
          style={styles.statsCard}
        >
          <View style={styles.cardHeader}>
            <Award size={24} color="#00b3b0" />
            <Text style={styles.cardTitle}>Total Statistics</Text>
          </View>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{totalCompleted}</Text>
              <Text style={styles.statLabel}>Dhikr Completed</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{daysActive}</Text>
              <Text style={styles.statLabel}>Days Active</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{streak}</Text>
              <Text style={styles.statLabel}>Current Streak</Text>
            </View>
          </View>
        </Animated.View>
        {/* Remove XP & Level Card, add celebration animation overlay */}
        {showCelebration && (
          <Animated.View
            style={[
              StyleSheet.absoluteFillObject,
              { justifyContent: 'center', alignItems: 'center', zIndex: 100 },
            ]}
            pointerEvents="none"
            entering={FadeInUp.duration(300)}
          >
            <ConfettiBurst show={showCelebration} />
            <Animated.Text
              style={{
                fontSize: 48,
                color: '#FFD700',
                fontFamily: 'Inter-Bold',
                textShadowColor: '#FFEB3B',
                textShadowOffset: { width: 0, height: 2 },
                textShadowRadius: 10,
                opacity: 0.95,
              }}
              entering={FadeInUp.duration(300)}
            >
              🎉
            </Animated.Text>
            <Animated.Text
              style={{
                fontSize: 24,
                color: '#00b3b0',
                fontFamily: 'Inter-SemiBold',
                marginTop: 12,
                opacity: 0.95,
                textAlign: 'center',
                textShadowColor: '#FFF',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 6,
              }}
              entering={FadeInUp.delay(200).duration(400)}
            >
              {todayCount} Dhikr Completed!
            </Animated.Text>
          </Animated.View>
        )}
        {/* Badges Section */}
        <Animated.View 
          entering={FadeInRight.delay(1400).duration(600)}
          style={styles.badgesCard}
        >
          <View style={styles.cardHeader}>
            <Award size={24} color="#FFD700" />
            <Text style={styles.cardTitle}>Badges</Text>
            <TouchableOpacity onPress={handleViewAllBadges} style={{marginLeft: 'auto'}}>
              <Text style={{color: '#00b3b0', fontFamily: 'Inter-SemiBold'}}>View All</Text>
            </TouchableOpacity>
          </View>
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12}}>
            {badges.map((badge, idx) => (
              <View key={idx} style={{backgroundColor: '#FFF9E6', borderRadius: 12, padding: 8, alignItems: 'center', minWidth: 64}}>
                <Text style={{fontSize: 24}}>{badge.icon}</Text>
                <Text style={{fontSize: 13, fontFamily: 'Inter-SemiBold', color: '#FF9500', textAlign: 'center'}}>{badge.title}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
      </ScrollView>
      <DhikrCardPopup
        isVisible={showDhikrCardPopup}
        onClose={() => setShowDhikrCardPopup(false)}
        dailyTarget={user?.preferences?.dailyTarget || 33}
        isDarkMode={isDarkMode}
      />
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
    color: isDarkMode ? '#FFF' : '#1F2937',
    marginBottom: 8,
    lineHeight: 34,
    paddingTop: 2,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: isDarkMode ? '#B0B0B0' : '#6B7280',
    lineHeight: 20,
    paddingTop: 2,
  },
  streakCard: {
    backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginHorizontal: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? '#353945' : '#E5E7EB',
    shadowColor: isDarkMode ? '#000' : '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  streakHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  streakIcon: {
    marginRight: 16,
  },
  streakContent: {
    flex: 1,
  },
  streakNumber: {
    fontSize: 36,
    fontFamily: 'Inter-Bold',
    color: '#FF6B35',
    lineHeight: 44,
    paddingTop: 2,
  },
  streakLabel: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#B0B0B0' : '#6B7280',
    lineHeight: 20,
    paddingTop: 2,
  },
  streakMessage: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: isDarkMode ? '#B0B0B0' : '#6B7280',
    fontStyle: 'italic',
    lineHeight: 18,
    paddingTop: 2,
  },
  todayCard: {
    backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? '#353945' : '#E5E7EB',
    shadowColor: isDarkMode ? '#000' : '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    color: isDarkMode ? '#FFF' : '#1F2937',
    marginLeft: 8,
    lineHeight: 22,
    paddingTop: 2,
  },
  progressBar: {
    height: 8,
    backgroundColor: isDarkMode ? '#353945' : '#E5E7EB',
    borderRadius: 4,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#00b3b0',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#B0B0B0' : '#6B7280',
    lineHeight: 18,
    paddingTop: 2,
  },
  weeklyCard: {
    backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? '#353945' : '#E5E7EB',
    shadowColor: isDarkMode ? '#000' : '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  weeklyChart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 80,
    alignItems: 'flex-end',
  },
  dayColumn: {
    alignItems: 'center',
    flex: 1,
  },
  dayBar: {
    width: 20,
    height: 60,
    backgroundColor: isDarkMode ? '#353945' : '#E5E7EB',
    borderRadius: 10,
    marginBottom: 8,
    justifyContent: 'flex-end',
  },
  dayBarFill: {
    backgroundColor: '#00b3b0',
    borderRadius: 10,
    width: '100%',
  },
  dayLabel: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#B0B0B0' : '#6B7280',
  },
  categoryCard: {
    backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? '#353945' : '#E5E7EB',
    shadowColor: isDarkMode ? '#000' : '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryList: {
    gap: 12,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: isDarkMode ? '#181A20' : '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: isDarkMode ? '#353945' : '#E5E7EB',
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#FFF' : '#1F2937',
    marginBottom: 2,
  },
  categoryStats: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: isDarkMode ? '#B0B0B0' : '#6B7280',
  },
  categoryProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryProgressBar: {
    width: 60,
    height: 6,
    backgroundColor: isDarkMode ? '#353945' : '#E5E7EB',
    borderRadius: 3,
  },
  categoryProgressFill: {
    height: '100%',
    backgroundColor: '#00b3b0',
    borderRadius: 3,
  },
  categoryPercentage: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#00b3b0',
    minWidth: 32,
  },
  statsCard: {
    backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? '#353945' : '#E5E7EB',
    shadowColor: isDarkMode ? '#000' : '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#00b3b0',
    lineHeight: 28,
    paddingTop: 2,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: isDarkMode ? '#B0B0B0' : '#6B7280',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
    paddingTop: 2,
  },
  badgesCard: {
    backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? '#353945' : '#E5E7EB',
    shadowColor: isDarkMode ? '#000' : '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  dailyProgressCard: {
    backgroundColor: isDarkMode ? '#23262F' : '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? '#353945' : '#E5E7EB',
    shadowColor: isDarkMode ? '#000' : '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  dailyProgressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dailyProgressCount: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: isDarkMode ? '#FFD580' : '#00b3b0',
  },
  dailyProgressBarContainer: {
    width: '100%',
  },
  dailyProgressBarBackground: {
    height: 8,
    backgroundColor: isDarkMode ? '#353945' : '#E5E5EA',
    borderRadius: 4,
    overflow: 'hidden',
  },
  dailyProgressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
});