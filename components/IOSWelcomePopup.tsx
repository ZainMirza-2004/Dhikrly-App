import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Dimensions, Image } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  withSpring,
  withSequence,
  withDelay,
  Easing,
  interpolate,
  Extrapolate,
  runOnJS
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { useUser } from '../contexts/UserContext';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface IOSWelcomePopupProps {
  isVisible: boolean;
  onClose: () => void;
  dailyGoal: number;
  isDarkMode: boolean;
}

const IOSWelcomePopup: React.FC<Omit<IOSWelcomePopupProps, 'isDarkMode'>> = (props) => {
  const { isDarkMode } = useUser();
  const popupOpacity = useSharedValue(0);
  const popupScale = useSharedValue(0.7);
  const popupPosition = useSharedValue(50);
  const backgroundOpacity = useSharedValue(0);
  const buttonScale = useSharedValue(1);
  const buttonGlow = useSharedValue(0);
  
  // Individual element animations
  const iconScale = useSharedValue(0);
  const iconRotation = useSharedValue(-180);
  const titleOpacity = useSharedValue(0);
  const titlePosition = useSharedValue(20);
  const messageOpacity = useSharedValue(0);
  const messagePosition = useSharedValue(15);
  const subMessageOpacity = useSharedValue(0);
  const goalNumberScale = useSharedValue(0);
  const goalNumberGlow = useSharedValue(0);
  const sparkleOpacity = useSharedValue(0);
  const confettiTrigger = useSharedValue(0);

  useEffect(() => {
    if (props.isVisible) {
      // Background entrance
      backgroundOpacity.value = withTiming(1, { 
        duration: 400, 
        easing: Easing.out(Easing.cubic) 
      });

      // Popup container entrance
      setTimeout(() => {
        popupOpacity.value = withTiming(1, { duration: 350 });
        popupScale.value = withSpring(1, {
          damping: 8,
          stiffness: 120,
        });
        popupPosition.value = withSpring(0, {
          damping: 12,
          stiffness: 100,
        });
      }, 150);

      // Icon entrance with rotation
      setTimeout(() => {
        iconScale.value = withSpring(1, { damping: 10, stiffness: 200 });
        iconRotation.value = withSpring(0, { damping: 15, stiffness: 150 });
      }, 400);

      // Title entrance
      setTimeout(() => {
        titleOpacity.value = withTiming(1, { duration: 300 });
        titlePosition.value = withSpring(0, { damping: 15, stiffness: 200 });
      }, 600);

      // Message entrance
      setTimeout(() => {
        messageOpacity.value = withTiming(1, { duration: 300 });
        messagePosition.value = withSpring(0, { damping: 15, stiffness: 200 });
      }, 750);

      // Goal number dramatic entrance
      setTimeout(() => {
        goalNumberScale.value = withSequence(
          withTiming(1.3, { duration: 200 }),
          withSpring(1, { damping: 8, stiffness: 200 })
        );
        goalNumberGlow.value = withSequence(
          withTiming(1, { duration: 300 }),
          withTiming(0.3, { duration: 500 })
        );
      }, 900);

      // Sub-message entrance
      setTimeout(() => {
        subMessageOpacity.value = withTiming(1, { duration: 300 });
      }, 1050);

      // Sparkle effects
      setTimeout(() => {
        sparkleOpacity.value = withSequence(
          withTiming(1, { duration: 400 }),
          withDelay(1000, withTiming(0, { duration: 600 }))
        );
      }, 1200);

      // Confetti trigger
      setTimeout(() => {
        confettiTrigger.value = withTiming(1, { duration: 100 });
      }, 1400);

      // Button glow animation
      setTimeout(() => {
        buttonGlow.value = withSequence(
          withDelay(500, withTiming(1, { duration: 800 })),
          withTiming(0.7, { duration: 1000 })
        );
      }, 1600);

    } else {
      // Exit animations
      popupOpacity.value = withTiming(0, { duration: 250 });
      popupScale.value = withTiming(0.85, { duration: 300 });
      backgroundOpacity.value = withTiming(0, { duration: 350 });
    }
  }, [props.isVisible]);

  const handlePressIn = () => {
    buttonScale.value = withTiming(0.92, { duration: 80 });
    buttonGlow.value = withTiming(1, { duration: 100 });
  };

  const handlePressOut = () => {
    buttonScale.value = withSpring(1, { damping: 10, stiffness: 300 });
    buttonGlow.value = withTiming(0, { duration: 200 });
    setTimeout(props.onClose, 150);
  };

  const backgroundStyle = useAnimatedStyle(() => ({
    opacity: backgroundOpacity.value,
  }));

  const popupStyle = useAnimatedStyle(() => ({
    opacity: popupOpacity.value,
    transform: [
      { scale: popupScale.value },
      { translateY: popupPosition.value }
    ],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: iconScale.value },
      { rotate: `${iconRotation.value}deg` }
    ],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titlePosition.value }],
  }));

  const messageStyle = useAnimatedStyle(() => ({
    opacity: messageOpacity.value,
    transform: [{ translateY: messagePosition.value }],
  }));

  const subMessageStyle = useAnimatedStyle(() => ({
    opacity: subMessageOpacity.value,
  }));

  const goalNumberStyle = useAnimatedStyle(() => ({
    transform: [{ scale: goalNumberScale.value }],
    shadowOpacity: goalNumberGlow.value * 0.6,
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
    shadowOpacity: 0.3 + (buttonGlow.value * 0.4),
  }));

  const sparkleStyle = useAnimatedStyle(() => ({
    opacity: sparkleOpacity.value,
  }));

  const confettiStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      confettiTrigger.value,
      [0, 1],
      [0, 1],
      Extrapolate.CLAMP
    )
  }));

  if (!props.isVisible) return null;

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 9999 }]} pointerEvents="box-none">
      {/* Ultra-Premium Blurred Background */}
      <Animated.View style={[StyleSheet.absoluteFill, backgroundStyle]}>
        <BlurView intensity={50} tint={isDarkMode ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={isDarkMode 
            ? ['rgba(0,0,0,0.6)', 'rgba(0,0,0,0.4)'] 
            : ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Premium Confetti Celebration */}
      <Animated.View style={[StyleSheet.absoluteFill, confettiStyle, { zIndex: 10 }]}> 
        <LottieView
          source={require('../assets/images/Confetti.json')}
          autoPlay
          loop={false}
          style={styles.confetti}
        />
      </Animated.View>

      {/* Floating Sparkles */}
      <Animated.View style={[StyleSheet.absoluteFill, sparkleStyle, { zIndex: 15 }]}>
        <View style={styles.sparkle1} />
        <View style={styles.sparkle2} />
        <View style={styles.sparkle3} />
        <View style={styles.sparkle4} />
      </Animated.View>

      {/* Premium Popup Container */}
      <Animated.View style={[styles.popupContainer, popupStyle]}>
        <View style={[styles.popup, isDarkMode && styles.popupDark]}>
                     {/* Dynamic Logo with Glow */}
           <Animated.View style={[styles.iconContainer, iconStyle]}>
             <Image
               source={require('../assets/images/dhikrly_new1.png')}
               style={styles.logoIcon}
               resizeMode="contain"
             />
           </Animated.View>

                     {/* Multi-Gradient Title */}
           <Animated.View style={[styles.titleWrapper, titleStyle]}>
             <Text style={styles.title}>Welcome to Dhikrly!</Text>
           </Animated.View>

          {/* Enhanced Message */}
          <Animated.View style={messageStyle}>
            <View style={styles.messageContainer}>
              <Text style={[styles.message, isDarkMode && styles.messageDark]}>
                Your spiritual journey starts with{' '}
              </Text>
              <Animated.View style={[styles.goalContainer, goalNumberStyle]}>
                <LinearGradient
                  colors={['#317b88', '#53828c', '#083749']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.goalGradient}
                >
                  <Text style={styles.goalNumber}>{props.dailyGoal}</Text>
                </LinearGradient>
              </Animated.View>
              <Text style={[styles.message, isDarkMode && styles.messageDark]}>
                {' '}daily dhikr
              </Text>
            </View>
          </Animated.View>

          {/* Elegant Sub-message */}
          <Animated.View style={subMessageStyle}>
            <Text style={[styles.subMessage, isDarkMode && styles.subMessageDark]}>
              AI-powered adaptive goals that grow with your spiritual progress
            </Text>
          </Animated.View>

          {/* Ultra-Premium Button */}
          <Animated.View style={buttonStyle}>
            <TouchableOpacity 
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              activeOpacity={0.95}
              style={styles.buttonWrapper}
            >
              <LinearGradient
                colors={['#083749', '#317b88', '#53828c']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.okButton}
              >
                <Text style={styles.okText}>Begin Your Journey</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  popupContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 20,
  },
  popup: {
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    shadowColor: '#083749',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 40,
    elevation: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  popupDark: {
    backgroundColor: 'rgba(24, 31, 46, 0.95)',
    borderColor: 'rgba(120, 132, 150, 0.3)',
  },
  iconContainer: {
    width: 120,
    height: 120,
    marginBottom: 24,
    marginTop: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconGradient: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#083749',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  iconGlow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(8, 55, 73, 0.2)',
    top: -10,
    left: -10,
    zIndex: -1,
  },
  logoIcon: {
    width: 100,
    height: 100,
  },
  titleWrapper: {
    position: 'relative',
    marginBottom: 24,
  },
  titleGradient: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  titleShadow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(8, 55, 73, 0.1)',
    borderRadius: 20,
    top: 2,
    left: 0,
    zIndex: -1,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
    letterSpacing: -0.8,
  },
  message: {
    fontSize: 17,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 12,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
    fontWeight: '500',
  },
  messageDark: {
    color: '#ffffff',
  },
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  goalContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  goalGradient: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    shadowColor: '#317b88',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  goalNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: 'white',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  subMessage: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
    fontWeight: '400',
  },
  subMessageDark: {
    color: '#9ca3af',
  },
  buttonWrapper: {
    shadowColor: '#083749',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 15,
  },
  okButton: {
    borderRadius: 18,
    paddingHorizontal: 40,
    paddingVertical: 18,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  okText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
    letterSpacing: -0.3,
  },
  bottomAccent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  sparkle1: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#53828c',
    top: '20%',
    left: '15%',
    shadowColor: '#53828c',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  sparkle2: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#317b88',
    top: '25%',
    right: '20%',
    shadowColor: '#317b88',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  sparkle3: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#083749',
    bottom: '30%',
    left: '25%',
    shadowColor: '#083749',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  sparkle4: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#317b88',
    bottom: '35%',
    right: '15%',
    shadowColor: '#317b88',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 7,
  },
  confetti: {
    width: screenWidth,
    height: screenHeight,
  },
});

export default IOSWelcomePopup;