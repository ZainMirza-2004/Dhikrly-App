import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring, Easing } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface TargetChangePopupProps {
  isVisible: boolean;
  onOk: () => void;
  onCancel: () => void;
  message: string;
  isDarkMode: boolean;
}

const TargetChangePopup: React.FC<TargetChangePopupProps> = ({ isVisible, onOk, onCancel, message, isDarkMode }) => {
  const popupOpacity = useSharedValue(0);
  const popupScale = useSharedValue(0.8);
  const popupPosition = useSharedValue(30);
  const backgroundOpacity = useSharedValue(0);

  React.useEffect(() => {
    if (isVisible) {
      backgroundOpacity.value = withTiming(1, { duration: 350, easing: Easing.out(Easing.cubic) });
      setTimeout(() => {
        popupOpacity.value = withTiming(1, { duration: 300 });
        popupScale.value = withSpring(1, { damping: 12, stiffness: 150 });
        popupPosition.value = withSpring(0, { damping: 15, stiffness: 100 });
      }, 100);
    } else {
      popupOpacity.value = withTiming(0, { duration: 200 });
      popupScale.value = withTiming(0.9, { duration: 250 });
      backgroundOpacity.value = withTiming(0, { duration: 350 });
    }
  }, [isVisible]);

  const backgroundStyle = useAnimatedStyle(() => ({ opacity: backgroundOpacity.value }));
  const popupStyle = useAnimatedStyle(() => ({
    opacity: popupOpacity.value,
    transform: [
      { scale: popupScale.value },
      { translateY: popupPosition.value }
    ],
  }));

  if (!isVisible) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, backgroundStyle]}>
        <BlurView intensity={40} tint={isDarkMode ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={isDarkMode ? ['rgba(0,0,0,0.5)', 'rgba(0,0,0,0.3)'] : ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[styles.popupContainer, popupStyle]}>
        <View style={styles.card}>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity style={[styles.button, styles.okButton]} onPress={onOk} activeOpacity={0.85}>
              <Text style={styles.okButtonText}>OK</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onCancel} activeOpacity={0.85}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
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
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: 'rgba(24,24,27,0.92)',
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  message: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 24,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    gap: 16,
  },
  button: {
    borderRadius: 14,
    paddingHorizontal: 28,
    paddingVertical: 12,
    minWidth: 100,
    alignItems: 'center',
  },
  okButton: {
    backgroundColor: '#FFD600',
  },
  okButtonText: {
    fontWeight: '700',
    color: '#18181b',
    fontSize: 16,
    letterSpacing: 0.2,
  },
  cancelButton: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  cancelButtonText: {
    fontWeight: '700',
    color: '#fff',
    fontSize: 16,
    letterSpacing: 0.2,
  },
});

export default TargetChangePopup; 