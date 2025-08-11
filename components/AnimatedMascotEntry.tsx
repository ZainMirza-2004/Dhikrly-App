import React, { useRef, useState } from 'react';
import {
  View,
  Dimensions,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
  useAnimatedProps,
  withDelay,
} from 'react-native-reanimated';
import LottieView from 'lottie-react-native';
import { BlurView } from 'expo-blur';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const ORB_SIZE = 48;
const ORB_SIZE_LARGE = 200;
const AnimatedMascotEntry: React.FC = () => {
  const [expanded, setExpanded] = useState(false);

  // Animation values
  // Calculate initial position: top-right of screen minus orb size and safe margin
  const initialX = SCREEN_WIDTH - ORB_SIZE - 16;
  const initialY = 55; // matches mascot container top
  const orbX = useSharedValue(initialX);
  const orbY = useSharedValue(initialY);
  const orbScale = useSharedValue(1);
  const orbZ = useSharedValue(10);
  const blurOpacity = useSharedValue(0);

  // Animate to center and grow
  const handlePress = () => {
    const scaleFactor = ORB_SIZE_LARGE / ORB_SIZE;
    const targetX = (SCREEN_WIDTH - ORB_SIZE * scaleFactor) / 2 + 75; // Offset 40px to the right
    const targetY = (SCREEN_HEIGHT - ORB_SIZE * scaleFactor) / 2 + 20;
    orbX.value = withTiming(targetX, { duration: 900 });
    orbY.value = withTiming(targetY, { duration: 900 });
    orbScale.value = withTiming(scaleFactor, { duration: 900 });
    blurOpacity.value = withTiming(1, { duration: 900 });
    setExpanded(true);
  };

  // Animate back to original position
  const handleReverse = () => {
    orbX.value = withTiming(initialX, { duration: 900 });
    orbY.value = withTiming(initialY, { duration: 900 });
    orbScale.value = withTiming(1, { duration: 900 });
    blurOpacity.value = withTiming(0, { duration: 900 });
    setExpanded(false);
  };

  // Orb animated style
  const orbStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: orbX.value,
    top: orbY.value,
    width: ORB_SIZE,
    height: ORB_SIZE,
    zIndex: orbZ.value,
    transform: [{ scale: orbScale.value }],
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  }));

  const blurStyle = useAnimatedStyle(() => ({
    opacity: blurOpacity.value,
  }));

  return (
    <>
      {/* Blur overlay */}
      <TouchableWithoutFeedback onPress={expanded ? handleReverse : undefined}>
        <Animated.View
          style={[StyleSheet.absoluteFillObject, blurStyle]}
          pointerEvents={expanded ? 'auto' : 'none'}
        >
          <BlurView intensity={50} style={StyleSheet.absoluteFillObject} />
        </Animated.View>
      </TouchableWithoutFeedback>

      {/* Orb */}
      <TouchableWithoutFeedback onPress={expanded ? undefined : handlePress}>
        <Animated.View style={orbStyle} pointerEvents="auto">
          <LottieView
            source={require('../assets/images/Round Gradient.json')}
            autoPlay
            loop
            style={{ width: ORB_SIZE, height: ORB_SIZE }}
          />
        </Animated.View>
      </TouchableWithoutFeedback>
    </>
  );
};

export default AnimatedMascotEntry;
