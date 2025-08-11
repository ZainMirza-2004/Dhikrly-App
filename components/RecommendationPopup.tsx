import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  withSpring,
  Easing
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';



interface IOSPopupProps {
  visible: boolean;
  onOk: () => void;
}

const IOSPopup: React.FC<IOSPopupProps> = ({ visible, onOk }) => {
  const popupOpacity = useSharedValue(0);
  const popupScale = useSharedValue(0.8);
  const popupPosition = useSharedValue(30);
  const backgroundOpacity = useSharedValue(0);
  const buttonScale = useSharedValue(1);

  useEffect(() => {
    if (visible) {
      backgroundOpacity.value = withTiming(1, { 
        duration: 350, 
        easing: Easing.out(Easing.cubic) 
      });
      
      setTimeout(() => {
        popupOpacity.value = withTiming(1, { duration: 300 });
        popupScale.value = withSpring(1, {
          damping: 12,
          stiffness: 150,
        });
        popupPosition.value = withSpring(0, {
          damping: 15,
          stiffness: 100,
        });
      }, 100);
    } else {
      popupOpacity.value = withTiming(0, { duration: 200 });
      popupScale.value = withTiming(0.9, { duration: 250 });
      backgroundOpacity.value = withTiming(0, { duration: 300 });
    }
  }, [visible]);

  const handlePressIn = () => {
    buttonScale.value = withTiming(0.95, { duration: 100 });
  };

  const handlePressOut = () => {
    buttonScale.value = withSpring(1, { damping: 15, stiffness: 200 });
    setTimeout(onOk, 100);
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

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Vibrant Blurred Background */}
      <Animated.View style={[StyleSheet.absoluteFill, backgroundStyle]}>
        <BlurView intensity={30} tint="light" style={StyleSheet.absoluteFill} />
      </Animated.View>

      {/* Popup Container */}
      <Animated.View style={[styles.popupContainer, popupStyle]}>
        <View style={styles.popup}>
          {/* Icon */}
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>📿</Text>
          </View>

          {/* Title with Gradient */}
          <LinearGradient
            colors={['#0891b2', '#0ea5e9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.titleContainer}
          >
            <Text style={styles.title}>Welcome to Dhikrly!</Text>
          </LinearGradient>

          {/* Message */}
          <Text style={styles.message}>
            We've set your daily target to{' '}
            <Text style={styles.highlight}>5 dhikr</Text> to help you get started.
          </Text>
          
          <Text style={styles.subMessage}>
            Dhikrly will intelligently increase your target based on your consistency and progress.
          </Text>

          {/* Dynamic Gradient Button */}
          <Animated.View style={buttonStyle}>
            <TouchableOpacity 
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#0891b2', '#0ea5e9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.okButton}
              >
                <Text style={styles.okText}>Let's Begin</Text>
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
    paddingHorizontal: 30,
    zIndex: 20,
  },
  popup: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
    shadowColor: '#0891b2',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 15,
    borderWidth: 1,
    borderColor: 'rgba(240, 240, 240, 0.8)',
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(8, 145, 178, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  icon: {
    fontSize: 48,
  },
  titleContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
    letterSpacing: -0.5,
  },
  message: {
    fontSize: 16,
    color: '#334155',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  subMessage: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  highlight: {
    fontWeight: '700',
    color: '#0891b2',
  },
  okButton: {
    borderRadius: 14,
    paddingHorizontal: 32,
    paddingVertical: 16,
    minWidth: 180,
    alignItems: 'center',
    shadowColor: '#0891b2',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  okText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
});

export default IOSPopup;