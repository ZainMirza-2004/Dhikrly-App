import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Image, Text, Dimensions, Platform, Easing } from 'react-native';
import { useRouter } from 'expo-router';

const { width, height } = Dimensions.get('window');

const ExistingUserWelcomeScreen = () => {
  const router = useRouter();

  // Animation values (match WelcomeScreen)
  const splashLogoOpacity = useRef(new Animated.Value(0)).current;
  const splashLogoScale = useRef(new Animated.Value(0.8)).current;
  const splashLogoTranslateX = useRef(new Animated.Value(0)).current;
  const splashTextOpacity = useRef(new Animated.Value(0)).current;
  const splashTextTranslateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Step 1: Logo entrance (500ms)
    Animated.parallel([
      Animated.timing(splashLogoOpacity, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(splashLogoScale, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Step 2: Split animation (1000ms)
      Animated.parallel([
        Animated.timing(splashLogoTranslateX, {
          toValue: -50,
          duration: 1000,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(splashTextOpacity, {
          toValue: 1,
          duration: 1000,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(splashTextTranslateX, {
          toValue: 50,
          duration: 1000,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Step 3: Hold (700ms)
        setTimeout(() => {
          // Step 4: Merge animation (1000ms)
          Animated.parallel([
            Animated.timing(splashLogoTranslateX, {
              toValue: 0,
              duration: 1000,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(splashTextTranslateX, {
              toValue: 0,
              duration: 1000,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(splashLogoScale, {
              toValue: 1,
              duration: 1000,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]).start(() => {
            setTimeout(() => {
              router.replace('/(tabs)');
            }, 200);
          });
        }, 700);
      });
    });
  }, []);

  return (
    <View style={styles.splashContainer}>
      {/* Splash Background */}
      <View style={styles.splashBackground} />
      {/* Splash Content Container */}
      <View style={styles.splashContentContainer}>
        {/* Splash Text "Dhikrly" - positioned behind logo */}
        <Animated.Text
          style={[
            styles.splashAppText,
            {
              opacity: splashTextOpacity,
              transform: [
                { translateX: splashTextTranslateX },
              ],
            },
          ]}
        >
          Dhikrly
        </Animated.Text>

        {/* Splash Logo - positioned in front of text */}
        <Animated.View
          style={[
            styles.splashLogoContainer,
            {
              opacity: splashLogoOpacity,
              transform: [
                { scale: splashLogoScale },
                { translateX: splashLogoTranslateX },
              ],
            },
          ]}
        >
          <Image
            source={require('../assets/images/dhikrly_new1.png')}
            style={styles.splashLogo}
            resizeMode="contain"
          />
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    width: width,
    height: height,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  splashBackground: {
    flex: 1,
    backgroundColor: '#121212',
  },
  splashContentContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashLogoContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    width: 100,
    height: 100,
    zIndex: 2,
  },
  splashLogo: {
    width: 100,
    height: 100,
    borderRadius: 20,
  },
  splashAppText: {
    position: 'absolute',
    fontSize: 28,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    zIndex: 1,
    fontFamily: Platform.OS === 'ios' ? 'San Francisco' : 'sans-serif',
    textShadowColor: 'rgba(255, 255, 255, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
});

export default ExistingUserWelcomeScreen; 