import React, { useState, useEffect, useRef } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Animated,
  Easing,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Image,
  Alert,
} from 'react-native';

import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoadingScreen from './LoadingScreen';
import { validateUsername, createUser } from '../utils/userManagerWrapper';
import { useUser } from '../contexts/UserContext';
import ExistingUserWelcomeScreen from './ExistingUserWelcomeScreen';

const { width, height } = Dimensions.get('window');

const questions = [
  {
    id: 'displayName',
    question: "What’s your name?",
    placeholder: "Your name...",
    key: 'displayName',
    type: 'text',
    multiline: false,
    color: '#006400', // Dark green
  },
  {
    id: 'username',
    question: "Choose a unique username",
    placeholder: "username",
    key: 'username',
    type: 'username',
    multiline: false,
    color: '#8B5CF6', // Purple
  },
  {
    id: 'goal',
    question: "What’s your goal with Dhikrly?",
    key: 'goal',
    type: 'choice',
    color: '#FFB6C1', // Light pink
    options: [
      "Build a habit",
      "Learn more",
      "Stay consistent"
    ]
  },
  {
    id: 'experience',
    question: "How long have you been practicing dhikr?",
    key: 'experience',
    type: 'choice',
    color: '#0000FF', // Blue
    options: [
      "Just starting out",
      "Less than a year",
      "More than 2 years"
    ],
    onAnswer: [
      {
        value: "Just starting out",
        recommendation: {
          dailyDhikr: 10,
          popup: {
            style: "apple_duolingo_premium_minimalistic",
            title: "Dhikrly Recommendation",
            message: "Dhikrly recommends doing 10 dhikr today."
          }
        }
      },
      {
        value: "Less than a year",
        recommendation: {
          dailyDhikr: 15,
          popup: {
            style: "apple_duolingo_premium_minimalistic",
            title: "Dhikrly Recommendation",
            message: "Dhikrly recommends doing 15 dhikr today."
          }
        }
      },
      {
        value: "More than 2 years",
        recommendation: {
          dailyDhikr: 25,
          popup: {
            style: "apple_duolingo_premium_minimalistic",
            title: "Dhikrly Recommendation",
            message: "Dhikrly recommends doing 25 dhikr today."
          }
        }
      }
    ]
  },
];

const loadingMessages = [
  'Dhikrly is personalising your experience...',
  'Preparing your daily dhikr goals...',
  'Setting up your spiritual journey...'
];

function WelcomeScreenImpl() {
  const router = useRouter();
  const { login } = useUser();
  
  // Splash screen state
  const [showSplash, setShowSplash] = useState(true);
  const [showWelcomeContent, setShowWelcomeContent] = useState(false);
  
  // Welcome screen state
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState({
    displayName: '',
    username: '',
    goal: '',
    experience: '',
  });

  // Username validation state
  const [usernameValidation, setUsernameValidation] = useState({
    isChecking: false,
    isValid: false,
    error: '',
  });

  const [showLoading, setShowLoading] = useState(false);
  let initialTarget = 10;

  const experienceTargetMap: Record<string, { target: number; message: string }> = {
    'Just starting out': {
      target: 10,
      message: 'Dhikrly recommends doing 10 dhikr a day to start out and then increase incrementally based on performance.'
    },
    'Less than a year': {
      target: 15,
      message: 'Dhikrly recommends doing 15 dhikr a day to build your habit. Your target will adapt as you grow!'
    },
    'More than 2 years': {
      target: 25,
      message: 'Dhikrly recommends doing 25 dhikr a day. Your plan will adapt to your consistency!'
    }
  };

  // Splash screen animation values
  const splashLogoOpacity = useRef(new Animated.Value(0)).current;
  const splashLogoScale = useRef(new Animated.Value(0.8)).current;
  const splashLogoTranslateX = useRef(new Animated.Value(0)).current;
  const splashTextOpacity = useRef(new Animated.Value(0)).current;
  const splashTextTranslateX = useRef(new Animated.Value(0)).current;
  const splashScreenOpacity = useRef(new Animated.Value(1)).current;

  // Welcome screen animation values
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const bgAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const questionExitAnim = useRef(new Animated.Value(0)).current; // 0 = visible, 1 = exit

  // Transition animation values
  const logoTransitionScale = useRef(new Animated.Value(1)).current;
  const logoTransitionY = useRef(new Animated.Value(0)).current;
  const questionSlideY = useRef(new Animated.Value(height)).current;
  const welcomeContentOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start splash animation when component mounts
    startSplashAnimation();
    
    // Start welcome screen glow animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1.2,
          duration: 2000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const startSplashAnimation = () => {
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
        // Logo moves left
        Animated.timing(splashLogoTranslateX, {
          toValue: -50,
          duration: 1000,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        // Text fades in and moves right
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
        // Step 3: Hold (800ms)
        setTimeout(() => {
          // Step 4: Merge animation (1000ms)
          Animated.parallel([
            // Logo moves back to center
            Animated.timing(splashLogoTranslateX, {
              toValue: 0,
              duration: 1000,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            // Text moves back to center (stays visible)
            Animated.timing(splashTextTranslateX, {
              toValue: 0,
              duration: 1000,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            // Logo scales up to cover the text
            Animated.timing(splashLogoScale, {
              toValue: 1,
              duration: 1000,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]).start(() => {
            // Step 5: Transition to welcome screen
            startTransitionToWelcome();
          });
        }, 700); // Hold duration
      });
    });
  };

  const startTransitionToWelcome = () => {
    // Show welcome content but keep it invisible
    setShowWelcomeContent(true);
    
    // Start transition animations
    Animated.parallel([
      // Fade out splash text
      Animated.timing(splashTextOpacity, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      // Scale up and move logo up (very gradual)
      Animated.timing(logoTransitionScale, {
        toValue: 1.5,
        duration: 1200,
        easing: Easing.bezier(0.42, 0, 0.58, 1),
        useNativeDriver: true,
      }),
      Animated.timing(logoTransitionY, {
        toValue: -92,
        duration: 1200,
        easing: Easing.bezier(0.42, 0, 0.58, 1),
        useNativeDriver: true,
      }),
      // Fade in welcome content background
      Animated.timing(welcomeContentOpacity, {
        toValue: 1,
        duration: 600,
        delay: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Slide up the question content
      Animated.parallel([
        Animated.timing(questionSlideY, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Finally hide splash screen
        setTimeout(() => {
          setShowSplash(false);
        }, 100);
      });
    });
  };

  const currentQuestion = questions[currentStep];
  const isLastQuestion = currentStep === questions.length - 1;
  const currentAnswer = answers[currentQuestion?.key as keyof typeof answers] || '';

  // Username validation effect
  useEffect(() => {
    if (currentStep === 1) {
      const username = answers.username.trim();
      if (!username) {
        setUsernameValidation({ isChecking: false, isValid: false, error: '' });
        return;
      }
      setUsernameValidation({ isChecking: true, isValid: false, error: '' });
      const timeout = setTimeout(async () => {
        const result = await validateUsername(username);
        setUsernameValidation({
          isChecking: false,
          isValid: result.isValid && result.isAvailable,
          error: result.error || '',
        });
      }, 200); // Reduced from 500ms to 200ms
      return () => clearTimeout(timeout);
    }
  }, [answers.username, currentStep]);

  // Save answer
  const updateAnswer = async (value: string) => {
    if (currentQuestion?.key === 'username') {
      setAnswers(prev => ({ ...prev, username: value }));
      
      // Validate username with debouncing
      if (value.length >= 3) {
        setUsernameValidation(prev => ({ ...prev, isChecking: true }));
        try {
          const validation = await validateUsername(value);
          setUsernameValidation({
            isChecking: false,
            isValid: validation.isValid && validation.isAvailable,
            error: validation.error || ''
          });
        } catch (error) {
          setUsernameValidation({
            isChecking: false,
            isValid: false,
            error: 'Failed to validate username'
          });
        }
      } else {
        setUsernameValidation({ isChecking: false, isValid: false, error: '' });
      }
    } else {
      setAnswers(prev => ({ ...prev, [currentQuestion?.key || '']: value }));
    }
    
    if (currentQuestion?.key === 'displayName') {
      await AsyncStorage.setItem('userName', value.trim());
    }
  };

  // Next step logic
  const handleNext = async () => {
    if (!currentAnswer.trim()) {
      return;
    }
    // Username step: block if invalid or checking
    if (currentStep === 1 && (!usernameValidation.isValid || usernameValidation.isChecking)) {
      return;
    }
    if (isLastQuestion) {
      // Animate question card out
      Animated.timing(questionExitAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(async () => {
        setShowLoading(true);
        try {
          const exp = answers.experience;
          const rec = experienceTargetMap[exp];
          const dailyTarget = rec ? rec.target : 10;
          await createUser({
            displayName: answers.displayName.trim(),
            username: answers.username.trim(),
            dailyTarget,
          });
          await login(answers.username.trim());
          // Let the LoadingScreen complete naturally - it will call onComplete when done
        } catch (err: any) {
          setShowLoading(false);
          Alert.alert('Error', err.message || 'Failed to create account. Please try again.');
          // Reset exit animation for retry
          questionExitAnim.setValue(0);
          return;
        }
      });
      return;
    }
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -50,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(bgAnim, {
        toValue: currentStep + 1,
        duration: 500,
        useNativeDriver: false,
      }),
    ]).start(() => {
      setCurrentStep(currentStep + 1);
      slideAnim.setValue(50);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const handleBack = () => {
    if (currentStep > 0) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 50,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(bgAnim, {
          toValue: currentStep - 1,
          duration: 500,
          useNativeDriver: false,
        }),
      ]).start(() => {
        setCurrentStep(currentStep - 1);
        
        slideAnim.setValue(-50);
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 400,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      });
    }
  };

  const handleOptionSelect = (option: string) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.key]: option,
    }));
    if (currentQuestion.key === 'experience' && currentQuestion.onAnswer) {
      const rec = currentQuestion.onAnswer.find((a: any) => a.value === option);
      if (rec && rec.recommendation && rec.recommendation.popup) {
        // This part of the logic is now handled by the new personalized popup
        // setRecommendationPopup({
        //   title: rec.recommendation.popup.title,
        //   message: rec.recommendation.popup.message,
        // });
      }
    }
  };

  const handleButtonPress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
    handleNext();
  };

  const backgroundColor = bgAnim.interpolate({
    inputRange: questions.map((_, i) => i),
    outputRange: questions.map(q => q.color)
  });

  // Render splash screen with transition
  if (showSplash) {
    return (
      <View style={styles.splashContainer}>
        {/* Splash Background */}
        <View style={styles.splashBackground} />
        
        {/* Welcome Screen Background (hidden initially) */}
        {showWelcomeContent && (
          <Animated.View style={[styles.welcomeBackground, { opacity: welcomeContentOpacity }]}>
            <Animated.View style={[styles.background, { backgroundColor }]} />
            
            <Animated.View 
              style={[
                styles.glowContainer, 
                { 
                  transform: [{ scale: glowAnim }],
                  opacity: glowAnim.interpolate({
                    inputRange: [1, 1.2],
                    outputRange: [0.7, 1]
                  })
                }
              ]}
            >
              <View style={styles.radialGradient}>
                <View style={styles.gradientCenter} />
              </View>
            </Animated.View>
            
            <View style={styles.darkOverlay} />
          </Animated.View>
        )}
        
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
                  { scale: Animated.multiply(splashLogoScale, logoTransitionScale) },
                  { translateX: splashLogoTranslateX },
                  { translateY: logoTransitionY },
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

        {/* Welcome Screen Content (slides up from bottom) */}
        {showWelcomeContent && (
          <Animated.View
            style={[
              styles.welcomeContentContainer,
              {
                opacity: welcomeContentOpacity,
                transform: [{ translateY: questionSlideY }],
              },
            ]}
          >
            <SafeAreaView style={styles.safeAreaTransition}>
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.containerTransition}
              >
                <View style={styles.contentTransition}>
                  <View style={styles.progressContainer}>
                    {questions.map((_, index) => (
                      <View
                        key={index}
                        style={[
                          styles.progressDot,
                          index <= currentStep && styles.progressDotActive,
                        ]}
                      />
                    ))}
                  </View>
          
                  <Animated.View
                    style={[
                      styles.questionContainer,
                      {
                        opacity: fadeAnim,
                        transform: [{ translateY: slideAnim }],
                      },
                    ]}
                  >
                    <Text style={styles.questionText}>{currentQuestion?.question}</Text>
                    
                    {currentQuestion?.type === 'username' ? (
                      <View style={{ width: '100%' }}>
                        <TextInput
                          style={[
                            styles.input,
                            usernameValidation.isValid && { borderColor: '#10B981' },
                            usernameValidation.error && { borderColor: '#EF4444' },
                          ]}
                          placeholder={currentQuestion?.placeholder}
                          placeholderTextColor="rgba(255,255,255,0.6)"
                          value={answers.username}
                          onChangeText={updateAnswer}
                          autoCapitalize="none"
                          autoCorrect={false}
                          textAlign="center"
                          maxLength={20}
                        />
                        {usernameValidation.isChecking && (
                          <Text style={{ color: '#8B5CF6', marginTop: 8, textAlign: 'center' }}>Checking username...</Text>
                        )}
                        {usernameValidation.isValid && !usernameValidation.isChecking && !usernameValidation.error && (
                          <Text style={{ color: '#10B981', marginTop: 8, textAlign: 'center' }}>Username is available!</Text>
                        )}
                        {usernameValidation.error && !usernameValidation.isChecking && (
                          <Text style={{ color: '#EF4444', marginTop: 8, textAlign: 'center' }}>{usernameValidation.error}</Text>
                        )}
                      </View>
                    ) : currentQuestion?.type === 'text' ? (
                      <TextInput
                        style={[
                          styles.input,
                          currentQuestion?.multiline && styles.multilineInput,
                        ]}
                        placeholder={currentQuestion?.placeholder}
                        placeholderTextColor="rgba(255,255,255,0.6)"
                        value={currentAnswer}
                        onChangeText={updateAnswer}
                        multiline={currentQuestion?.multiline}
                        numberOfLines={currentQuestion?.multiline ? 3 : 1}
                        autoCapitalize="sentences"
                        textAlignVertical={currentQuestion?.multiline ? 'top' : 'center'}
                      />
                    ) : (
                      <View style={styles.optionsContainer}>
                        {currentQuestion?.options?.map((option, index) => (
                          <TouchableOpacity
                            key={index}
                            style={[
                              styles.optionButton,
                              currentAnswer === option && styles.optionButtonSelected
                            ]}
                            onPress={() => handleOptionSelect(option)}
                            activeOpacity={0.7}
                          >
                            <Text style={[
                              styles.optionText,
                              currentAnswer === option && styles.optionTextSelected
                            ]}>
                              {option}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </Animated.View>
          
                  <View style={styles.buttonContainer}>
                    {currentStep > 0 && (
                      <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                        <Text style={styles.backButtonText}>Back</Text>
                      </TouchableOpacity>
                    )}
                    
                    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                      <TouchableOpacity
                        style={[
                          styles.nextButton,
                          (!currentAnswer.trim() || (currentStep === 1 && (!usernameValidation.isValid || usernameValidation.isChecking))) && styles.nextButtonDisabled,
                        ]}
                        onPress={handleButtonPress}
                        disabled={!currentAnswer.trim() || (currentStep === 1 && (!usernameValidation.isValid || usernameValidation.isChecking))}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.nextButtonText}>
                          {isLastQuestion ? 'Begin Journey ✨' : 'Continue'}
                        </Text>
                      </TouchableOpacity>
                    </Animated.View>
                  </View>
                </View>
              </KeyboardAvoidingView>
            </SafeAreaView>
          </Animated.View>
        )}
      </View>
    );
  }

  // Render loading screen if showLoading is true
  if (showLoading) {
    return <LoadingScreen animateIn={true} onComplete={() => {
      setShowLoading(false);
      router.replace('/(tabs)');
    }} />;
  }

  // Render welcome screen (fallback, should rarely be shown)
  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View style={[styles.background, { backgroundColor }]} />
  
      <Animated.View 
        style={[
          styles.glowContainer, 
          { 
            transform: [{ scale: glowAnim }],
            opacity: glowAnim.interpolate({
              inputRange: [1, 1.2],
              outputRange: [0.7, 1]
            })
          }
        ]}
      >
        <View style={styles.radialGradient}>
          <View style={styles.gradientCenter} />
        </View>
      </Animated.View>
  
      <View style={styles.darkOverlay} />
  
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.content}>
          <View style={styles.logoContainer}>
            <Image
              source={require('../assets/images/dhikrly_new1.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <View style={styles.progressContainer}>
            {questions.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.progressDot,
                  index <= currentStep && styles.progressDotActive,
                ]}
              />
            ))}
          </View>
  
          <Animated.View
            style={[
              styles.questionContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Text style={styles.questionText}>{currentQuestion?.question}</Text>
            
            {currentQuestion?.type === 'username' ? (
              <View style={{ width: '100%' }}>
                <TextInput
                  style={[
                    styles.input,
                    usernameValidation.isValid && { borderColor: '#10B981' },
                    usernameValidation.error && { borderColor: '#EF4444' },
                  ]}
                  placeholder={currentQuestion?.placeholder}
                  placeholderTextColor="rgba(255,255,255,0.6)"
                  value={answers.username}
                  onChangeText={updateAnswer}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textAlign="center"
                  maxLength={20}
                />
                {usernameValidation.isChecking && (
                  <Text style={{ color: '#8B5CF6', marginTop: 8, textAlign: 'center' }}>Checking username...</Text>
                )}
                {usernameValidation.isValid && !usernameValidation.isChecking && !usernameValidation.error && (
                  <Text style={{ color: '#10B981', marginTop: 8, textAlign: 'center' }}>Username is available!</Text>
                )}
                {usernameValidation.error && !usernameValidation.isChecking && (
                  <Text style={{ color: '#EF4444', marginTop: 8, textAlign: 'center' }}>{usernameValidation.error}</Text>
                )}
              </View>
            ) : currentQuestion?.type === 'text' ? (
              <TextInput
                style={[
                  styles.input,
                  currentQuestion?.multiline && styles.multilineInput,
                ]}
                placeholder={currentQuestion?.placeholder}
                placeholderTextColor="rgba(255,255,255,0.6)"
                value={currentAnswer}
                onChangeText={updateAnswer}
                multiline={currentQuestion?.multiline}
                numberOfLines={currentQuestion?.multiline ? 3 : 1}
                autoCapitalize="sentences"
                textAlignVertical={currentQuestion?.multiline ? 'top' : 'center'}
              />
            ) : (
              <View style={styles.optionsContainer}>
                {currentQuestion?.options?.map((option, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.optionButton,
                      currentAnswer === option && styles.optionButtonSelected
                    ]}
                    onPress={() => handleOptionSelect(option)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.optionText,
                      currentAnswer === option && styles.optionTextSelected
                    ]}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </Animated.View>
  
          <View style={styles.buttonContainer}>
            {currentStep > 0 && (
              <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>
            )}
            
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <TouchableOpacity
                style={[
                  styles.nextButton,
                  !currentAnswer.trim() && styles.nextButtonDisabled,
                ]}
                onPress={handleButtonPress}
                disabled={!currentAnswer.trim()}
                activeOpacity={0.8}
              >
                <Text style={styles.nextButtonText}>
                  {isLastQuestion ? 'Begin Journey ✨' : 'Continue'}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function WelcomeScreenWrapper() {
  const { isOnboarded, isLoading } = useUser();

  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: '#121212' }} />;
  }

  if (isOnboarded) {
    return <ExistingUserWelcomeScreen />;
  }

  return <WelcomeScreenImpl />;
}

const styles = StyleSheet.create({
  // Splash Screen Styles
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
  welcomeBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
  welcomeContentContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 3,
  },
  safeAreaTransition: {
    flex: 1,
  },
  containerTransition: {
    flex: 1,
  },
  contentTransition: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 200, // Add padding to account for logo space
  },

  // Original Welcome Screen Styles
  safeArea: {
    flex: 1,
    backgroundColor: '#121212',
  },
  background: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  glowContainer: {
    position: 'absolute',
    right: -60,
    top: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 0,
  },
  darkOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    zIndex: 2,
  },
  container: {
    flex: 1,
    zIndex: 3,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 30,
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 35,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 150,
    height: 150,
    borderRadius: 35,
  },
  progressContainer: {
    flexDirection: 'row',
    marginBottom: 40,
    gap: 12,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  progressDotActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  questionContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 40,
  },
  questionText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 32,
    textShadowColor: 'rgba(255, 255, 255, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  input: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 18,
    fontSize: 16,
    color: '#ffffff',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    textAlign: 'center',
  },
  multilineInput: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: 18,
  },
  optionsContainer: {
    width: '100%',
    marginTop: 10,
  },
  optionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 15,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  optionButtonSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 5,
  },
  optionText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    textAlign: 'center',
  },
  optionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
    textShadowColor: 'rgba(255, 255, 255, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  backButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  backButtonText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16,
    fontWeight: '600',
  },
  nextButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 25,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  nextButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    shadowOpacity: 0.1,
  },
  nextButtonText: {
    color: '#000000',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  radialGradient: {
    width: 220,
    height: 220,
    borderRadius: 110,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  gradientCenter: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'white',
    opacity: 0.3,
  },
});