import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, Easing, Dimensions, StyleSheet, Platform, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

const messages = [
  'Personalising your Dhikr experience',
  'Building your spiritual routine',
  'Curating meaningful reminders',
  'Preparing blessings for your day',
];



const LoadingScreen = ({ onComplete, animateIn = true }: { onComplete?: () => void, animateIn?: boolean }) => {
  const [messageIndex, setMessageIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  
  // Animated values for smooth transitions
  const fadeAnim = useRef(new Animated.Value(animateIn ? 0 : 1)).current;
  const scaleAnim = useRef(new Animated.Value(animateIn ? 0.95 : 1)).current;
  const messageAnim = useRef(new Animated.Value(0)).current;
  const hasCompleted = useRef(false);

  useEffect(() => {
    if (animateIn) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }


         // Message cycling with carousel wheel effect
     let index = 0;
     const animateMessage = () => {
       index = (index + 1) % messages.length;
       
       // If we're going from last to first message, create seamless loop
       if (index === 0) {
         // First animate to show the first message at the bottom
         Animated.timing(messageAnim, {
           toValue: -(messages.length) * 60,
           duration: 800,
           easing: Easing.inOut(Easing.cubic),
           useNativeDriver: true,
         }).start(() => {
           // Then instantly jump back to first position without animation
           messageAnim.setValue(0);
         });
       } else {
         // Normal animation for other transitions
         Animated.timing(messageAnim, {
           toValue: -index * 60,
           duration: 800,
           easing: Easing.inOut(Easing.cubic),
           useNativeDriver: true,
         }).start();
       }
     };
     
     const msgInterval = setInterval(animateMessage, 1800);

    // Auto-complete after 9 seconds
    const timeout = setTimeout(() => {
      if (!hasCompleted.current) {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }).start(() => {
          hasCompleted.current = true;
          if (onComplete) onComplete();
        });
      }
    }, 9000);

    return () => {
      clearInterval(msgInterval);
      clearTimeout(timeout);
    };
  }, []);



  if (!isVisible) return null;

    return (
    <View style={styles.root}>
      {/* Black background */}
      <View style={styles.backgroundGradient} />
      
      <Animated.View 
        style={[
          styles.centerContent,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          }
        ]}
      >
        {/* Playground Animation */}
        <View style={styles.animationContainer}>
          <LottieView
            source={require('../assets/images/Round Gradient.json')}
            style={styles.playgroundAnimation}
            autoPlay
            loop
            speed={1}
          />
        </View>
        
        {/* Message Area */}
        <View style={styles.messageContainer}>
          <View style={styles.textViewport}>
            <Animated.View style={[styles.textContainer, { transform: [{ translateY: messageAnim }] }]}>
              {/* Original messages */}
              {messages.map((msg, i) => (
                <View key={`original-${i}`} style={styles.textItem}>
                  <Text style={styles.messageText}>{msg}</Text>
                </View>
              ))}
              {/* Duplicate first message at the end for seamless loop */}
              <View key="duplicate-first" style={styles.textItem}>
                <Text style={styles.messageText}>{messages[0]}</Text>
              </View>
            </Animated.View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1000,
    backgroundColor: '#14121e',
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
    backgroundColor: '#000000',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 40,
    zIndex: 10,
  },
  animationContainer: {
    marginBottom: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  playgroundAnimation: {
    width: 300,
    height: 300,
    backgroundColor: 'transparent',
  },
  messageContainer: {
    marginBottom: 56,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 30,
  },
  textViewport: {
    height: 60,
    overflow: 'hidden',
    width: '100%',
  },
  textContainer: {
    width: '100%',
  },
  textItem: {
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  messageText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '400',
    textAlign: 'center',
    letterSpacing: -0.2,
    lineHeight: 24,
    // Apple's SF Pro font system
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'System',
  },

});

export default LoadingScreen;