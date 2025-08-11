import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView } from 'react-native';
import ArabicText from '@/components/ArabicText';
import { getDemoArabicText } from '@/utils/arabicText';

/**
 * Demo screen to showcase Arabic text rendering improvements
 * Tests various Arabic text scenarios with diacritics
 */
export default function ArabicDemoScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Arabic Text Rendering Demo</Text>
          <Text style={styles.subtitle}>
            Testing proper diacritics (harakat) and letter shaping
          </Text>
        </View>

        {/* Demo Section 1: Basic Arabic Text */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Basic Arabic Text</Text>
          <ArabicText size={20} color="#2E7D32">
            اللَّهُمَّ أَنْتَ رَبِّي
          </ArabicText>
        </View>

        {/* Demo Section 2: Text with Diacritics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Text with Diacritics (Harakat)</Text>
          <ArabicText size={18} color="#1F2937">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </ArabicText>
        </View>

        {/* Demo Section 3: Longer Text */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Longer Arabic Text</Text>
          <ArabicText size={16} color="#374151">
            {getDemoArabicText()}
          </ArabicText>
        </View>

        {/* Demo Section 4: Different Sizes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. Different Font Sizes</Text>
          <ArabicText size={14} color="#6B7280" style={styles.marginBottom}>
            صغير - Small text
          </ArabicText>
          <ArabicText size={18} color="#374151" style={styles.marginBottom}>
            متوسط - Medium text
          </ArabicText>
          <ArabicText size={24} color="#1F2937" style={styles.marginBottom}>
            كبير - Large text
          </ArabicText>
          <ArabicText size={32} color="#2E7D32">
            كبير جداً - Extra large text
          </ArabicText>
        </View>

        {/* Demo Section 5: Different Alignments */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>5. Text Alignment</Text>
          <ArabicText size={18} color="#374151" style={[styles.marginBottom, { textAlign: 'right' }]}>
            محاذاة لليمين - Right aligned
          </ArabicText>
          <ArabicText size={18} color="#374151" style={[styles.marginBottom, { textAlign: 'center' }]}>
            محاذاة للوسط - Center aligned
          </ArabicText>
        </View>

        {/* Demo Section 6: Complex Diacritics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6. Complex Diacritics</Text>
          <ArabicText size={20} color="#059669">
            قُلْ هُوَ اللَّهُ أَحَدٌ ﴿١﴾ اللَّهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ﴿٤﴾
          </ArabicText>
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <Text style={styles.infoTitle}>Technical Details</Text>
          <Text style={styles.infoText}>
            • Font: Scheherazade New (optimized for Arabic diacritics){'\n'}
            • Text Processing: arabic-reshaper + bidi-js{'\n'}
            • Direction: Right-to-Left (RTL){'\n'}
            • Letter Shaping: Automatic joining and positioning{'\n'}
            • Diacritics: Proper stacking and placement
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    lineHeight: 22,
  },
  section: {
    marginBottom: 30,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    color: '#1F2937',
    marginBottom: 16,
  },
  marginBottom: {
    marginBottom: 12,
  },
  infoSection: {
    marginTop: 20,
    padding: 20,
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#059669',
  },
  infoTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    color: '#059669',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#047857',
    lineHeight: 20,
  },
}); 