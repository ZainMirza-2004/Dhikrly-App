import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Circle, Line, Defs, RadialGradient, Stop } from 'react-native-svg';

interface MascotProps {
  mood?: 'default' | 'celebrate' | 'resting';
  animate?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: 64,
  md: 120,
  lg: 180,
};

const Mascot: React.FC<MascotProps> = ({ mood = 'default', animate = true, size = 'md' }) => {
  const baseSize = SIZE_MAP[size] || SIZE_MAP.md;
  const headRadius = baseSize * 0.18;
  const bodyLength = baseSize * 0.32;
  const armLength = baseSize * 0.22;
  const legLength = baseSize * 0.28;
  const stroke = baseSize * 0.045;

  // Animation: floating up and down, gentle scaling
  const float = useSharedValue(0);
  const scale = useSharedValue(1);

  React.useEffect(() => {
    if (animate) {
      float.value = withRepeat(
        withTiming(-10, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
      scale.value = withRepeat(
        withTiming(1.04, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      float.value = withTiming(0, { duration: 400 });
      scale.value = withTiming(1, { duration: 400 });
    }
  }, [animate]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: float.value },
      { scale: scale.value },
    ],
  }));

  // Colors
  const lineColor = '#B2D8D8'; // pastel green/blue

  // SVG coordinates
  const cx = baseSize / 2;
  const cy = baseSize * 0.22 + headRadius;
  const bodyY1 = cy + headRadius;
  const bodyY2 = bodyY1 + bodyLength;
  const armY = bodyY1 + baseSize * 0.08;
  const armXOffset = armLength * 0.95;
  const legY1 = bodyY2;
  const legY2 = legY1 + legLength;
  const legXOffset = baseSize * 0.13;

  return (
    <Animated.View style={[{ width: baseSize, height: baseSize }, animatedStyle]}>
      <Svg width={baseSize} height={baseSize}>
        <Defs>
          <RadialGradient
            id="mascotHeadGradient"
            cx="50%"
            cy="50%"
            rx="50%"
            ry="50%"
            fx="50%"
            fy="50%"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0%" stopColor="#C6F0F6" stopOpacity="1" />
            <Stop offset="60%" stopColor="#E6F4F1" stopOpacity="0.95" />
            <Stop offset="100%" stopColor="#F8FAFC" stopOpacity="0.85" />
          </RadialGradient>
        </Defs>
        {/* Head (orb/blob, slightly oval for softness) */}
        <Circle
          cx={cx}
          cy={cy}
          r={headRadius}
          fill="url(#mascotHeadGradient)"
        />
        {/* Body */}
        <Line
          x1={cx}
          y1={bodyY1}
          x2={cx}
          y2={bodyY2}
          stroke={lineColor}
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        {/* Arms */}
        <Line
          x1={cx - armXOffset}
          y1={armY}
          x2={cx + armXOffset}
          y2={armY}
          stroke={lineColor}
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        {/* Left Leg */}
        <Line
          x1={cx}
          y1={legY1}
          x2={cx - legXOffset}
          y2={legY2}
          stroke={lineColor}
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        {/* Right Leg */}
        <Line
          x1={cx}
          y1={legY1}
          x2={cx + legXOffset}
          y2={legY2}
          stroke={lineColor}
          strokeWidth={stroke}
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
};

export default Mascot;