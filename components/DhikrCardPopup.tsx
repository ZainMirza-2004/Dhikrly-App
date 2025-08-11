import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  withSpring, 
  Easing 
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import DhikrCard from './DhikrCard';

interface DhikrCardPopupProps {
  isVisible: boolean;
  onClose: () => void;
  dailyTarget: number;
  isDarkMode: boolean;
}

const DhikrCardPopup: React.FC<DhikrCardPopupProps> = ({ isVisible, onClose, dailyTarget, isDarkMode }) => {
  const [shouldRender, setShouldRender] = useState(isVisible);
  const popupOpacity = useSharedValue(0);
  const popupScale = useSharedValue(0.7);
  const popupPosition = useSharedValue(50);
  const backgroundOpacity = useSharedValue(0);

  useEffect(() => {
    if (isVisible) {
      setShouldRender(true);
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
    } else if (shouldRender) {
      // Exit animations
      popupOpacity.value = withTiming(0, { duration: 250 });
      popupScale.value = withTiming(0.85, { duration: 300 });
      backgroundOpacity.value = withTiming(0, { duration: 350 });
      // Wait for blur to fade out before unmounting
      const timeout = setTimeout(() => setShouldRender(false), 350);
      return () => clearTimeout(timeout);
    }
  }, [isVisible]);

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

  if (!shouldRender) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Blurred Background */}
      <Animated.View style={[StyleSheet.absoluteFill, backgroundStyle]}>
        <BlurView intensity={40} tint={isDarkMode ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={isDarkMode 
            ? ['rgba(0,0,0,0.5)', 'rgba(0,0,0,0.3)'] 
            : ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Centered Card Only */}
      <Animated.View style={[styles.popupContainer, popupStyle]}>
        <DhikrCard dailyTarget={dailyTarget} onOk={onClose} />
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
});

export default DhikrCardPopup;