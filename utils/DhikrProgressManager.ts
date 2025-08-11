import AsyncStorage from '@react-native-async-storage/async-storage';
import { dhikrData } from '../data/dhikrData';

export interface CategoryProgress {
  completed: number;
  total: number;
  percentage: number;
}

export interface OverallProgress {
  todayCount: number;
  totalCompleted: number;
  streak: number;
  daysActive: number;
  categoryProgress: { [key: string]: CategoryProgress };
}

export default class DhikrProgressManager {
  static async getTodayCount(): Promise<number> {
    const todayCount = await AsyncStorage.getItem('todayCount');
    return parseInt(todayCount || '0', 10);
  }

  static async setTodayCount(count: number): Promise<void> {
    await AsyncStorage.setItem('todayCount', count.toString());
  }

  static async incrementTodayCount(): Promise<number> {
    const count = await DhikrProgressManager.getTodayCount();
    const newCount = count + 1;
    await DhikrProgressManager.setTodayCount(newCount);
    return newCount;
  }

  static async getTotalCompleted(): Promise<number> {
    const total = await AsyncStorage.getItem('totalCompleted');
    return parseInt(total || '0', 10);
  }

  static async setTotalCompleted(count: number): Promise<void> {
    await AsyncStorage.setItem('totalCompleted', count.toString());
  }

  static async incrementTotalCompleted(): Promise<number> {
    const count = await DhikrProgressManager.getTotalCompleted();
    const newCount = count + 1;
    await DhikrProgressManager.setTotalCompleted(newCount);
    return newCount;
  }

  static async getStreak(): Promise<number> {
    const streak = await AsyncStorage.getItem('streak');
    return parseInt(streak || '0', 10);
  }

  static async setStreak(count: number): Promise<void> {
    await AsyncStorage.setItem('streak', count.toString());
  }

  static async getDaysActive(): Promise<number> {
    const days = await AsyncStorage.getItem('daysActive');
    return parseInt(days || '0', 10);
  }

  static async setDaysActive(count: number): Promise<void> {
    await AsyncStorage.setItem('daysActive', count.toString());
  }

  static async getCategoryProgress(): Promise<{ [key: string]: CategoryProgress }> {
    const progress: { [key: string]: CategoryProgress } = {};
    for (const [categoryId, category] of Object.entries(dhikrData as Record<string, { title: string; items: any[] }>)) {
      const categoryProgressKey = `category_progress_${categoryId}`;
      const savedProgress = await AsyncStorage.getItem(categoryProgressKey);
      if (savedProgress) {
        progress[categoryId] = JSON.parse(savedProgress);
      } else {
        // Calculate manually
        let completedCount = 0;
        for (const dhikr of category.items) {
          const dhikrProgressKey = `dhikr_progress_${dhikr.id}`;
          const dhikrProgress = await AsyncStorage.getItem(dhikrProgressKey);
          if (dhikrProgress) {
            const parsed = JSON.parse(dhikrProgress);
            if (parsed.completed) completedCount++;
          }
        }
        progress[categoryId] = {
          completed: completedCount,
          total: category.items.length,
          percentage: (completedCount / category.items.length) * 100,
        };
      }
    }
    return progress;
  }

  static async getOverallProgress(): Promise<OverallProgress> {
    const [todayCount, totalCompleted, streak, daysActive, categoryProgress] = await Promise.all([
      DhikrProgressManager.getTodayCount(),
      DhikrProgressManager.getTotalCompleted(),
      DhikrProgressManager.getStreak(),
      DhikrProgressManager.getDaysActive(),
      DhikrProgressManager.getCategoryProgress(),
    ]);
    return {
      todayCount,
      totalCompleted,
      streak,
      daysActive,
      categoryProgress,
    };
  }

  static async incrementDhikr(
    dhikrId: string,
    categoryId: string
  ): Promise<void> {
    // Mark dhikr as completed if not already
    const dhikrProgressKey = `dhikr_progress_${dhikrId}`;
    let dhikrProgress = await AsyncStorage.getItem(dhikrProgressKey);
    let alreadyCompleted = false;
    if (dhikrProgress) {
      const parsed = JSON.parse(dhikrProgress);
      alreadyCompleted = parsed.completed;
      if (!parsed.completed) {
        parsed.completed = true;
        parsed.count = (parsed.count || 0) + 1;
        await AsyncStorage.setItem(dhikrProgressKey, JSON.stringify(parsed));
      } else {
        parsed.count = (parsed.count || 0) + 1;
        await AsyncStorage.setItem(dhikrProgressKey, JSON.stringify(parsed));
      }
    } else {
      await AsyncStorage.setItem(dhikrProgressKey, JSON.stringify({ completed: true, count: 1 }));
    }
    // Update todayCount and totalCompleted only if this is the first completion today
    if (!alreadyCompleted) {
      await DhikrProgressManager.incrementTodayCount();
      await DhikrProgressManager.incrementTotalCompleted();
    }
    // Update category progress
    await DhikrProgressManager.updateCategoryProgress(categoryId);
  }

  static async updateCategoryProgress(categoryId: string): Promise<void> {
    const category = (dhikrData as Record<string, { title: string; items: any[] }>)[categoryId];
    let completedCount = 0;
    for (const item of category.items) {
      const itemProgressKey = `dhikr_progress_${item.id}`;
      const itemProgress = await AsyncStorage.getItem(itemProgressKey);
      if (itemProgress) {
        const progress = JSON.parse(itemProgress);
        if (progress.completed) completedCount++;
      }
    }
    const categoryProgress = {
      completed: completedCount,
      total: category.items.length,
      percentage: (completedCount / category.items.length) * 100,
    };
    await AsyncStorage.setItem(
      `category_progress_${categoryId}`,
      JSON.stringify(categoryProgress)
    );
  }

  static async resetAllProgress(): Promise<void> {
    // Reset all dhikr, category, and overall progress
    const keys = await AsyncStorage.getAllKeys();
    const dhikrProgressKeys = keys.filter((k) => k.startsWith('dhikr_progress_'));
    const categoryProgressKeys = keys.filter((k) => k.startsWith('category_progress_'));
    await AsyncStorage.multiRemove([
      ...dhikrProgressKeys,
      ...categoryProgressKeys,
      'todayCount',
      'totalCompleted',
      'streak',
      'daysActive',
    ]);
  }

  /**
   * Returns an array of the last 7 days (including today) and their dhikr counts.
   * Each item: { date: string (YYYY-MM-DD), count: number }
   */
  static async getWeeklyProgress(): Promise<Array<{ date: string; count: number }>> {
    const result: Array<{ date: string; count: number }> = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      // Try both new and legacy keys for compatibility
      let count = 0;
      const legacyCount = await AsyncStorage.getItem('todayCount');
      if (i === 0 && legacyCount !== null) {
        count = parseInt(legacyCount, 10);
      } else {
        count = parseInt((await AsyncStorage.getItem(`todayCount_${dateStr}`)) || '0', 10);
      }
      result.push({ date: dateStr, count });
    }
    return result;
  }
}
