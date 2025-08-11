import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Sunrise, Sunset, Moon, TrendingUp } from 'lucide-react-native';

interface DhikrCardProps {
  dailyTarget?: number;
  onOk?: () => void;
}

const DhikrCard: React.FC<DhikrCardProps> = ({ dailyTarget = 33, onOk }) => {
  const [split, setSplit] = useState({ morning: 0, evening: 0, beforeSleep: 0 });

  useEffect(() => {
    const calculateSplit = (target: number) => {
      if (target <= 0) return { morning: 0, evening: 0, beforeSleep: 0 };
      const morning = Math.round(target * 0.4);
      const evening = Math.round(target * 0.4);
      let beforeSleep = target - morning - evening;
      if (beforeSleep < 0) beforeSleep = 0;
      const total = morning + evening + beforeSleep;
      const difference = target - total;
      return { morning: morning + difference, evening, beforeSleep };
    };
    setSplit(calculateSplit(dailyTarget));
  }, [dailyTarget]);

  const dhikrItems = [
    { icon: Sunrise, text: 'Morning Dhikr', count: split.morning },
    { icon: Sunset, text: 'Evening Dhikr', count: split.evening },
    { icon: Moon, text: 'Before Sleep', count: split.beforeSleep },
  ];

  return (
    <View style={styles.cardContainer}>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <TrendingUp size={18} color="#FFD600" style={{ marginRight: 6 }} />
          <Text style={styles.recommendationText}>Dhikrly's Recommendation</Text>
        </View>
        <Text style={styles.title}>Today's Split</Text>
        <View style={{ height: 10 }} />
        {dhikrItems.map((item, idx) => (
          item.count > 0 && (
            <View key={idx} style={styles.dhikrRow}>
              <View style={styles.dhikrLabelRow}>
                <item.icon size={18} color="#FFF" style={{ marginRight: 8 }} />
                <Text style={styles.dhikrText}>{item.text}</Text>
              </View>
              <Text style={styles.dhikrCount}>{item.count}</Text>
            </View>
          )
        ))}
        {onOk && (
          <TouchableOpacity style={styles.okButton} onPress={onOk} activeOpacity={0.85}>
            <Text style={styles.okButtonText}>OK</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: 'rgba(36,35,36,255)',
    borderRadius: 22,
    padding: 24,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(58,58,59,255)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  recommendationText: {
    color: '#FFD600',
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: 'bold',
    marginTop: 2,
    marginBottom: 10,
    letterSpacing: 0.1,
  },
  dhikrRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    width: '100%',
  },
  dhikrLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dhikrText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '500',
  },
  dhikrCount: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    minWidth: 32,
    textAlign: 'right',
  },
  okButton: {
    marginTop: 18,
    alignSelf: 'center',
    backgroundColor: '#FFD600',
    borderRadius: 14,
    paddingHorizontal: 36,
    paddingVertical: 12,
    minWidth: 120,
    alignItems: 'center',
    shadowColor: '#FFD600',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  okButtonText: {
    fontWeight: '700',
    color: '#18181b',
    fontSize: 16,
    letterSpacing: 0.2,
  },
});

export default DhikrCard; 