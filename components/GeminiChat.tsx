import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  FlatList, 
  ActivityIndicator, 
  KeyboardAvoidingView, 
  Platform, 
  StyleSheet, 
  Animated,
  Dimensions,
  StatusBar,
  Keyboard,
  ListRenderItem,
  Text as RNText
} from 'react-native';
import * as Haptics from 'expo-haptics';
import axios from 'axios';
import Constants from 'expo-constants';
import LottieView from 'lottie-react-native';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const GEMINI_API_KEY = Constants.expoConfig?.extra?.GEMINI_API_KEY || Constants.manifest?.extra?.GEMINI_API_KEY;

// Type definitions
interface Message {
  from: 'user' | 'dua';
  text: string;
  timestamp: number;
}

interface MessageBubbleProps {
  item: Message;
  index: number;
  animate?: boolean;
}

interface FloatingDuaGuideProps {
  visible: boolean;
}

// Islamic Green and Gold Color Palette
const COLORS = {
  background: '#0A0A0A',
  surface: '#1A1A1A',
  surfaceElevated: '#2A2A2A',
  text: '#FFFFFF',
  textSecondary: '#B0B0B0',
  textTertiary: '#6B6B6B',
  islamicGreen: '#4A7C59',
  islamicGreenLight: '#5A8C69',
  islamicGreenDark: '#3A6B49',
  gold: '#D4AF37',
  goldLight: '#E4BF47',
  goldDark: '#C49F27',
  error: '#FF6B6B',
  shadow: 'rgba(0, 0, 0, 0.8)',
  overlay: 'rgba(0, 0, 0, 0.3)'
};

const TypingIndicator = () => {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = () => {
      const duration = 600;
      const delay = 200;
      
      Animated.sequence([
        Animated.timing(dot1, { toValue: 1, duration: duration / 2, useNativeDriver: true }),
        Animated.timing(dot1, { toValue: 0, duration: duration / 2, useNativeDriver: true }),
      ]).start();
      
      setTimeout(() => {
        Animated.sequence([
          Animated.timing(dot2, { toValue: 1, duration: duration / 2, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 0, duration: duration / 2, useNativeDriver: true }),
        ]).start();
      }, delay);
      
      setTimeout(() => {
        Animated.sequence([
          Animated.timing(dot3, { toValue: 1, duration: duration / 2, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 0, duration: duration / 2, useNativeDriver: true }),
        ]).start();
      }, delay * 2);
    };

    animate();
    const interval = setInterval(animate, 1800);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.typingContainer}>
      <View style={styles.duaAvatar}>
        <LottieView
          source={require('../assets/images/Round Gradient.json')}
          autoPlay
          loop
          style={styles.avatarLottie}
        />
      </View>
      <View style={styles.typingBubble}>
        <View style={styles.typingDotsContainer}>
          <Animated.View style={[styles.typingDot, { opacity: dot1 }]} />
          <Animated.View style={[styles.typingDot, { opacity: dot2 }]} />
          <Animated.View style={[styles.typingDot, { opacity: dot3 }]} />
        </View>
      </View>
    </View>
  );
};

// Add a helper to render formatted text for Gemini's output
function renderFormattedText(text: string) {
  // Split into lines for block-level formatting
  const lines = text.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let inList = false;
  let listType: 'ul' | 'ol' | null = null;
  let listItems: React.ReactNode[] = [];
  let key = 0;

  const flushList = () => {
    if (inList && listItems.length > 0) {
      elements.push(
        <View key={`list-${key++}`} style={{ marginVertical: 4, marginLeft: 16 }}>
          {listItems}
        </View>
      );
      listItems = [];
    }
    inList = false;
    listType = null;
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    // Headings: #, ##, ###
    if (/^#{1,3} /.test(trimmed)) {
      flushList();
      const level = trimmed.match(/^#+/)![0].length;
      const content = trimmed.replace(/^#{1,3} /, '');
      elements.push(
        <RNText
          key={`heading-${key++}`}
          style={{
            fontWeight: 'bold',
            fontSize: level === 1 ? 22 : level === 2 ? 19 : 17,
            marginVertical: 6,
            color: '#4A7C59',
          }}
        >
          {content}
        </RNText>
      );
      return;
    }
    // Unordered list
    if (/^[-*•] /.test(trimmed)) {
      if (!inList || listType !== 'ul') {
        flushList();
        inList = true;
        listType = 'ul';
      }
      const content = trimmed.replace(/^[-*•] /, '');
      listItems.push(
        <View key={`ul-${key++}`} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 2 }}>
          <RNText style={{ fontSize: 15, marginRight: 8, color: '#4A7C59' }}>•</RNText>
          <RNText style={{ fontSize: 15, color: '#fff' }}>{content}</RNText>
        </View>
      );
      return;
    }
    // Ordered list
    if (/^\d+\. /.test(trimmed)) {
      if (!inList || listType !== 'ol') {
        flushList();
        inList = true;
        listType = 'ol';
      }
      const content = trimmed.replace(/^\d+\. /, '');
      const number = trimmed.match(/^\d+/)![0];
      listItems.push(
        <View key={`ol-${key++}`} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 2 }}>
          <RNText style={{ fontSize: 15, marginRight: 8, color: '#D4AF37' }}>{number}.</RNText>
          <RNText style={{ fontSize: 15, color: '#fff' }}>{content}</RNText>
        </View>
      );
      return;
    }
    // Empty line = paragraph break
    if (trimmed === '') {
      flushList();
      elements.push(<View key={`br-${key++}`} style={{ height: 8 }} />);
      return;
    }
    // Paragraph
    flushList();
    // Inline formatting: bold (**text**), italics (*text*), code (`code`)
    let formatted: React.ReactNode[] = [];
    let lastIdx = 0;
    const regex = /\*\*(.*?)\*\*|\*(.*?)\*|`([^`]+)`/g;
    let match;
    let subKey = 0;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIdx) {
        formatted.push(line.slice(lastIdx, match.index));
      }
      if (match[1]) {
        // Bold
        formatted.push(
          <RNText key={`b-${key}-${subKey++}`} style={{ fontWeight: 'bold', color: '#D4AF37' }}>{match[1]}</RNText>
        );
      } else if (match[2]) {
        // Italic
        formatted.push(
          <RNText key={`i-${key}-${subKey++}`} style={{ fontStyle: 'italic', color: '#B0B0B0' }}>{match[2]}</RNText>
        );
      } else if (match[3]) {
        // Code
        formatted.push(
          <RNText key={`c-${key}-${subKey++}`} style={{ fontFamily: 'monospace', backgroundColor: '#222', color: '#D4AF37', paddingHorizontal: 2 }}>{match[3]}</RNText>
        );
      }
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < line.length) {
      formatted.push(line.slice(lastIdx));
    }
    elements.push(
      <RNText key={`p-${key++}`} style={{ fontSize: 15, color: '#fff', marginBottom: 2 }}>{formatted}</RNText>
    );
  });
  flushList();
  return elements;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ item, index, animate = true }) => {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animate) {
      slideAnim.setValue(0);
      opacityAnim.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, [animate]);

  const formatText = (text: string): string => {
    // Basic text formatting for better readability
    return text
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold markdown
      .replace(/\*(.*?)\*/g, '$1') // Remove italic markdown
      .trim();
  };

  const formatTime = (date: number): string => {
    return new Date(date).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  return (
    <Animated.View
      style={[
        styles.messageContainer,
        item.from === 'dua' ? styles.duaMessageContainer : styles.userMessageContainer,
        {
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        }
      ]}
    >
      {item.from === 'dua' && (
        <View style={styles.duaAvatar}>
          <LottieView
            source={require('../assets/images/Round Gradient.json')}
            autoPlay
            loop
            style={styles.avatarLottie}
          />
        </View>
      )}
      
      <View style={styles.messageBubbleContainer}>
        <View style={[
          styles.messageBubble,
          item.from === 'dua' ? styles.duaBubble : styles.userBubble
        ]}>
          {item.from === 'dua'
            ? renderFormattedText(item.text)
            : <Text style={styles.messageText}>{item.text}</Text>
          }
        </View>
        
        <Text style={[
          styles.timestamp,
          item.from === 'dua' ? styles.duaTimestamp : styles.userTimestamp
        ]}>
          {formatTime(item.timestamp || Date.now())}
        </Text>
      </View>
    </Animated.View>
  );
};

const FloatingDuaGuide: React.FC<FloatingDuaGuideProps> = ({ visible }) => {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();

      // Floating animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, {
            toValue: -8,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(floatAnim, {
            toValue: 8,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[
      styles.floatingGuide,
      {
        opacity: opacityAnim,
        transform: [
          { scale: scaleAnim },
          { translateY: floatAnim }
        ]
      }
    ]}>
      <View style={styles.floatingGuideContent}>
        <LottieView
          source={require('../assets/images/Round Gradient.json')}
          autoPlay
          loop
          style={styles.floatingAvatarLottie}
        />
        <View style={styles.floatingTextContainer}>
          <Text style={styles.floatingTitle}>Dua is here</Text>
          <Text style={styles.floatingSubtitle}>Ask about dhikr & spirituality</Text>
        </View>
      </View>
    </Animated.View>
  );
};

// --- Enhanced formatting utilities for Dua's responses ---
interface FormattingOptions {
  useEmojis?: boolean;
  breakLongParagraphs?: boolean;
  addSpacing?: boolean;
  highlightKeyTerms?: boolean;
}

class DuaResponseFormatter {
  private static duaPersonality = {
    greeting: ['🌙', '✨', '🕌', '💚'],
    blessing: ['🤲', '💚', '✨', '🌟'],
    quran: ['📖', '✨', '🕌'],
    dua: ['🤲', '💫', '🌙'],
    dhikr: ['📿', '✨', '💚'],
    guidance: ['🧭', '💡', '✨'],
    peace: ['☮️', '🕊️', '💚'],
    heart: ['💚', '❤️', '✨']
  };

  static formatResponse(text: string, options: FormattingOptions = {}): string {
    const {
      useEmojis = true,
      breakLongParagraphs = true,
      addSpacing = true,
      highlightKeyTerms = false // No longer highlight key terms
    } = options;

    let formatted = text;

    // Step 1: Add contextual emojis and structure (with emoji limit, only at section/heading starts)
    const emojiLimit = formatted.length < 300 ? 3 : 5;
    formatted = this.addContextualEmojis(formatted, useEmojis, emojiLimit);
    
    // Step 2: Create proper headings and sections (no **text** for subheadings)
    formatted = this.createSections(formatted);
    
    // Step 3: Format lists and bullet points
    formatted = this.enhanceLists(formatted);
    
    // Step 4: (No longer highlight Islamic terms)
    // Step 5: Break long paragraphs for readability
    if (breakLongParagraphs) {
      formatted = this.breakLongParagraphs(formatted);
    }
    
    // Step 6: Add proper spacing
    if (addSpacing) {
      formatted = this.addSpacing(formatted);
    }

    // Step 7: Remove all bold (**) and italic (*) markdown except for headings and list markers
    formatted = this.stripMarkdown(formatted);

    return formatted.trim();
  }

  // Only add a single emoji per response, and only if contextually appropriate (greeting, heading, or special case)
  private static addContextualEmojis(text: string, useEmojis: boolean, maxEmojis: number = 1): string {
    if (!useEmojis) return text;
    let emojiAdded = false;
    // Helper to replace only the first match at the start of the response
    function replaceFirst(pattern: RegExp, replacer: string) {
      return (str: string) => {
        if (emojiAdded) return str;
        const match = str.match(pattern);
        if (match && match.index === 0) {
          emojiAdded = true;
          return str.replace(pattern, replacer);
        }
        return str;
      };
    }
    // Only add emoji if the response starts with a greeting, heading, or special phrase
    text = replaceFirst(/^(السلام عليكم|Assalamu alaikum)/im, '🌙 $1 🤲')(text);
    text = replaceFirst(/^(وعليكم السلام|Wa alaikum assalam)/im, '✨ $1 💚')(text);
    text = replaceFirst(/^(بسم الله|Bismillah)/im, '🌟 $1 ✨')(text);
    text = replaceFirst(/^(الحمد لله|Alhamdulillah|alhamdulillah)/im, '🤲 $1 💚')(text);
    text = replaceFirst(/^(إن شاء الله|Insha'Allah|insha'allah)/im, '✨ $1 🌙')(text);
    text = replaceFirst(/^(مشاء الله|Masha'Allah|masha'allah)/im, '🌟 $1 ✨')(text);
    text = replaceFirst(/^(dua|du'a|supplication)/im, '🤲 $1')(text);
    text = replaceFirst(/^(dhikr|zikr|remembrance)/im, '📿 $1')(text);
    text = replaceFirst(/^(Quran|Qur'an|القرآن)/im, '📖 $1')(text);
    text = replaceFirst(/^(Surah|سورة)/im, '✨ $1')(text);
    return text;
  }

  // Do not use **text** for subheadings, just use heading markdown
  private static createSections(text: string): string {
    // Main topics become h2 headings
    text = text.replace(
      /^(Here are|These are|Some|Let me share|I recommend)(.+?:)$/gm,
      '## $1$2'
    );
    // Benefits, steps, types become h3 headings
    text = text.replace(
      /^(Benefits|Steps|Types|Ways|Methods|Examples)(.+?:)$/gm,
      '### $1$2'
    );
    // Q&A format
    text = text.replace(
      /^(Q:|Question:|A:|Answer:)/gm,
      '$1'
    );
    return text;
  }

  private static enhanceLists(text: string): string {
    // Enhance numbered lists with better formatting
    text = text.replace(
      /^(\d+)\.\s*(.+)$/gm,
      '**$1.** $2'
    );

    // Enhance bullet points
    text = text.replace(
      /^[-*]\s*(.+)$/gm,
      '• **$1**'
    );

    // Create sub-points with better indentation
    text = text.replace(
      /^  [-*]\s*(.+)$/gm,
      '  ◦ *$1*'
    );

    return text;
  }

  private static highlightKeyTerms(text: string): string {
    // Highlight important Islamic concepts
    const keyTerms = [
      'Allah', 'Prophet Muhammad', 'Sunnah', 'Hadith', 'Sahih',
      'Jannah', 'Dunya', 'Akhirah', 'Tawakkul', 'Sabr',
      'Iman', 'Islam', 'Ihsan', 'Tawhid', 'Shirk',
      'Salah', 'Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha',
      'Qiyam', 'Tahajjud', 'Suhoor', 'Iftar', 'Ramadan',
      'Hajj', 'Umrah', 'Zakat', 'Sadaqah'
    ];

    keyTerms.forEach(term => {
      const regex = new RegExp(`\\b(${term})\\b`, 'gi');
      text = text.replace(regex, '**$1**');
    });

    // Highlight Arabic terms in italics
    text = text.replace(
      /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+)/g,
      '*$1*'
    );

    return text;
  }

  private static breakLongParagraphs(text: string): string {
    return text.replace(
      /^(.{200,}?)([.!?])\s+(.)/gm,
      '$1$2\n\n$3'
    );
  }

  private static addSpacing(text: string): string {
    // Add spacing around sections
    text = text.replace(/^(#{1,3})/gm, '\n$1');
    
    // Add spacing around lists
    text = text.replace(/^([•\-\*]|\d+\.)/gm, '\n$1');
    
    // Clean up multiple newlines
    text = text.replace(/\n{3,}/g, '\n\n');
    
    return text;
  }

  // Remove all **text** and *text* except for headings and list markers, intelligently process asterisks
  private static stripMarkdown(text: string): string {
    // Split into lines for intelligent processing
    const lines = text.split(/\r?\n/);
    const processed: string[] = [];
    for (let line of lines) {
      const trimmed = line.trim();
      // If heading (## or ###), remove asterisks inside
      if (/^#{2,3}\s/.test(trimmed)) {
        processed.push(line.replace(/\*/g, ''));
        continue;
      }
      // If bullet (•, -, *), remove asterisks from the rest of the line
      if (/^([•\-\*])\s/.test(trimmed)) {
        const bullet = trimmed[0];
        const rest = trimmed.slice(1).replace(/\*/g, '');
        processed.push(bullet + rest);
        continue;
      }
      // If numbered list, remove asterisks from rest
      if (/^\d+\.\s/.test(trimmed)) {
        processed.push(line.replace(/\*/g, ''));
        continue;
      }
      // Otherwise, remove all asterisks that are not surrounded by spaces (not literal)
      processed.push(line.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/(\S)\*(\S)/g, '$1$2'));
    }
    // Final pass: remove any stray asterisks not part of heading or list
    return processed.join('\n').replace(/([^#•\-\d\s])\*/g, '$1').replace(/\*([^#•\-\d\s])/g, '$1');
  }

  // Specialized formatters for different types of content
  static formatDuaResponse(arabicText: string, transliteration: string, translation: string, benefits?: string[]): string {
    let formatted = `## 🤲 Sacred Dua\n\n`;
    
    formatted += `### ✨ Arabic:\n*${arabicText}*\n\n`;
    
    if (transliteration) {
      formatted += `### 🗣️ Transliteration:\n**${transliteration}**\n\n`;
    }
    
    formatted += `### 📖 Translation:\n"${translation}"\n\n`;
    
    if (benefits && benefits.length > 0) {
      formatted += `### 💚 Benefits:\n`;
      benefits.forEach(benefit => {
        formatted += `• **${benefit}**\n`;
      });
    }
    
    return formatted;
  }

  static formatDhikrResponse(dhikr: string, count: number, time?: string, benefits?: string[]): string {
    let formatted = `## 📿 Recommended Dhikr\n\n`;
    
    formatted += `### ✨ Dhikr:\n**${dhikr}**\n\n`;
    
    formatted += `### 🔢 Count:\n**${count} times**\n\n`;
    
    if (time) {
      formatted += `### ⏰ Best Time:\n*${time}*\n\n`;
    }
    
    if (benefits && benefits.length > 0) {
      formatted += `### 🌟 Spiritual Benefits:\n`;
      benefits.forEach(benefit => {
        formatted += `• ${benefit}\n`;
      });
    }
    
    return formatted;
  }

  static formatGuidanceResponse(topic: string, points: string[]): string {
    let formatted = `## 🧭 Spiritual Guidance: ${topic}\n\n`;
    
    points.forEach((point, index) => {
      formatted += `### ${index + 1}. 💡 ${point.split('.')[0]}\n`;
      formatted += `${point.substring(point.indexOf('.') + 1).trim()}\n\n`;
    });
    
    formatted += `*May Allah guide us all on the straight path.* 🤲✨\n`;
    
    return formatted;
  }
}

export default function GeminiChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [showFloatingGuide, setShowFloatingGuide] = useState<boolean>(true);
  const flatListRef = useRef<FlatList<Message>>(null);
  const inputRef = useRef<TextInput>(null);
  const [typingText, setTypingText] = useState<string | null>(null);
  const [hasUserSentFirstMessage, setHasUserSentFirstMessage] = useState(false);

  useEffect(() => {
    // Hide floating guide after first message
    if (messages.length > 0) {
      setTimeout(() => setShowFloatingGuide(false), 2000);
    }
  }, [messages.length]);

  useEffect(() => {
    // Initial welcome message
    setTimeout(() => {
      setMessages([{
        from: 'dua' as const,
        text: 'السلام عليكم ورحمة الله وبركاته\n\nWelcome to your spiritual companion. I am Dua, here to guide you through the beautiful world of dhikr, duas, and Islamic spirituality. How may I assist you today?',
        timestamp: Date.now()
      }]);
    }, 1000);
  }, []);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    // Haptic feedback
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const userMsg: Message = { 
      from: 'user', 
      text: input.trim(),
      timestamp: Date.now()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    if (!hasUserSentFirstMessage) setHasUserSentFirstMessage(true);

    // Auto-scroll to bottom
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      // Improved system prompt for context-aware, direct answers and enthusiastic Dhikrly feature mentions
      const improvedSystemPrompt = `You are Dua, a knowledgeable and compassionate Islamic spiritual guide and mascot of Dhikrly.

If the user's question is about dhikr, duas, spirituality, or the Dhikrly app, answer directly and succinctly: give the practical answer or advice first, then (if helpful) add a brief explanation. Avoid lengthy introductions or background unless the user specifically asks for it.

If the user's question is a general question about Dhikrly (such as "What is Dhikrly?", "How does Dhikrly work?", or "How does Dhikrly help me do more dhikr?"), give a comprehensive, enthusiastic answer. Mention Dhikrly's use of gamification, AI, and its exact features: XP, streaks, badges, adaptive daily goals, progress tracking, and spiritual guidance. Explain how these features help users build a consistent habit of dhikr and make the experience engaging and rewarding.

For other questions, only mention these features if they are directly relevant to the user's query.

If the user's question is general (e.g., about time, weather, math, or unrelated topics), answer directly and concisely, without relating everything to dhikr or spirituality, unless the user specifically asks for spiritual advice or context.

FORMATTING GUIDELINES:
- Use Markdown for headings, lists, and structure
- Only use an emoji if it is contextually helpful
- Keep answers clear and easy to scan

RESPONSE STRUCTURE EXAMPLES:
- Give the direct/practical answer first
- Use '## Main Topic' for primary sections
- Use '### Subtopic' for subsections
- Use bullet points or numbered lists for lists
- Do not use bold or italic markdown

User question: ${input}`;

      let prependIntro = '';
      if (!hasUserSentFirstMessage && messages.filter(m => m.from === 'user').length === 0) {
        prependIntro = "I'm Dua, your friendly AI guide from Dhikrly. ";
      }

      const res = await axios.post(
        `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          contents: [{ parts: [{ text: improvedSystemPrompt }] }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 1024,
          }
        }
      );

      const aiText = res.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 
        "I apologize, but I couldn't process your request at this moment. Please try again, and I'll be happy to help you with your spiritual journey.";
      // Format the response
      const formattedText = DuaResponseFormatter.formatResponse(prependIntro + aiText, {
        useEmojis: true,
        breakLongParagraphs: true,
        addSpacing: true,
        highlightKeyTerms: false
      });
      // Typing animation for AI response
      setTypingText("");
      let i = 0;
      const typeNext = () => {
        setTypingText(formattedText.slice(0, i + 1));
        if (i < formattedText.length - 1) {
          i++;
          setTimeout(typeNext, formattedText[i] === '\n' ? 0 : 18);
        } else {
          setMessages(prev => [...prev, { 
            from: 'dua' as const, 
            text: formattedText,
            timestamp: Date.now()
          }]);
          setTypingText(null);
        }
      };
      typeNext();

      // Haptic feedback for response
      if (Platform.OS === 'ios') {
        setTimeout(() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }, 500);
      }

    } catch (err: unknown) {
      console.error('API Error:', err);
      let errorMsg = "I'm having trouble connecting right now. Please check your internet connection and try again. May Allah make it easy for you.";
      
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as any;
        if (axiosError.response?.status === 403) {
          errorMsg = "There seems to be an authentication issue. Please check your API configuration.";
        } else if (axiosError.response?.status === 429) {
          errorMsg = "I'm receiving many requests right now. Please wait a moment and try again.";
        }
      }
      const formattedError = DuaResponseFormatter.formatResponse(errorMsg);
      setMessages(prev => [...prev, { 
        from: 'dua' as const, 
        text: formattedError,
        timestamp: Date.now()
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const renderMessage: ListRenderItem<Message> = ({ item, index }) => (
    <MessageBubble item={item} index={index} />
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      
      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerAvatar}>
              <LottieView
                source={require('../assets/images/Round Gradient.json')}
                autoPlay
                loop
                style={styles.headerAvatarLottie}
              />
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={styles.headerTitle}>Dua</Text>
              <Text style={styles.headerSubtitle}>Your Spiritual Guide</Text>
            </View>
          </View>
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(_, i) => i.toString()}
          contentContainerStyle={styles.messagesContainer}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={typingText ? (
            <MessageBubble item={{ from: 'dua', text: typingText, timestamp: Date.now() }} index={-1} animate={false} />
          ) : null}
        />

        {/* Floating Guide */}
        <FloatingDuaGuide visible={showFloatingGuide && messages.length === 0} />

        {/* Typing Indicator */}
        {loading && <TypingIndicator />}

        {/* Input Area */}
        <View style={styles.inputContainer}>
          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={styles.textInput}
              value={input}
              onChangeText={setInput}
              placeholder="Ask Dua Anything…"
              placeholderTextColor={COLORS.textTertiary}
              multiline
              maxLength={500}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              blurOnSubmit={false}
              editable={!loading}
              selectionColor={COLORS.islamicGreen}
            />
            
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!input.trim() || loading) && styles.sendButtonDisabled
              ]}
              onPress={sendMessage}
              disabled={!input.trim() || loading}
              activeOpacity={0.8}
            >
              <Ionicons 
                name="send" 
                size={20} 
                color={(!input.trim() || loading) ? COLORS.textTertiary : COLORS.background} 
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  header: {
    backgroundColor: COLORS.surface,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceElevated,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    marginRight: 12,
  },
  headerAvatarLottie: {
    width: 40,
    height: 40,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  messagesContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    alignItems: 'flex-end',
  },
  duaMessageContainer: {
    alignSelf: 'flex-start',
  },
  userMessageContainer: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  duaAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    marginRight: 12,
    marginBottom: 20,
  },
  avatarLottie: {
    width: 36,
    height: 36,
  },
  messageBubbleContainer: {
    maxWidth: SCREEN_WIDTH * 0.75,
  },
  messageBubble: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  duaBubble: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: COLORS.islamicGreen,
    borderBottomRightRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400',
  },
  duaMessageText: {
    color: COLORS.text,
  },
  userMessageText: {
    color: COLORS.text,
  },
  timestamp: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: '400',
  },
  duaTimestamp: {
    color: COLORS.textTertiary,
    textAlign: 'left',
  },
  userTimestamp: {
    color: COLORS.textTertiary,
    textAlign: 'right',
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 20,
    marginHorizontal: 20,
  },
  typingBubble: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  typingDotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.islamicGreen,
    marginHorizontal: 2,
  },
  floatingGuide: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.3,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 1000,
  },
  floatingGuideContent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: COLORS.surfaceElevated,
  },
  floatingAvatarLottie: {
    width: 48,
    height: 48,
    marginRight: 12,
  },
  floatingTextContainer: {
    flex: 1,
  },
  floatingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  floatingSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  inputContainer: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceElevated,
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: Platform.OS === 'ios' ? 12 : 2, // was 34/16, now 10px more for both
    marginTop: 10, // add extra space above the input area
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.text,
    maxHeight: 100,
    marginRight: 12,
    borderWidth: 1,
    borderColor: COLORS.surfaceElevated,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.islamicGreen,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.surfaceElevated,
  },
});