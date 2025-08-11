import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { User, UserProfile, UserPreferences, OnboardingData, UsernameValidationResult } from '../types/user';

class UserManager {
  private static instance: UserManager;
  private currentUser: User | null = null;

  private constructor() {}

  static getInstance(): UserManager {
    if (!UserManager.instance) {
      UserManager.instance = new UserManager();
    }
    return UserManager.instance;
  }

  // Static methods for easier access
  static async validateUsernameStatic(username: string): Promise<UsernameValidationResult> {
    return UserManager.getInstance().validateUsername(username);
  }

  static async createUserStatic(onboardingData: OnboardingData): Promise<User> {
    return UserManager.getInstance().createUser(onboardingData);
  }

  static async loginStatic(username: string): Promise<User> {
    return UserManager.getInstance().login(username);
  }

  static async isOnboardedStatic(): Promise<boolean> {
    return UserManager.getInstance().isOnboarded();
  }

  static async getCurrentUserStatic(): Promise<User | null> {
    return UserManager.getInstance().getCurrentUser();
  }

  static async updatePreferencesStatic(preferences: Partial<UserPreferences>): Promise<void> {
    return UserManager.getInstance().updatePreferences(preferences);
  }

  static async updateUserStatic(updates: Partial<User>): Promise<void> {
    return UserManager.getInstance().updateUser(updates);
  }

  static async logoutStatic(): Promise<void> {
    return UserManager.getInstance().logout();
  }

  static async refreshUserStatic(): Promise<User | null> {
    return UserManager.getInstance().refreshUser();
  }

  // Check if user is onboarded
  async isOnboarded(): Promise<boolean> {
    try {
      const username = await AsyncStorage.getItem('username');
      const displayName = await AsyncStorage.getItem('displayName');
      return !!(username && displayName);
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      return false;
    }
  }

  // Get stored user credentials
  async getStoredCredentials(): Promise<{ username: string; displayName: string } | null> {
    try {
      const username = await AsyncStorage.getItem('username');
      const displayName = await AsyncStorage.getItem('displayName');
      
      if (username && displayName) {
        return { username, displayName };
      }
      return null;
    } catch (error) {
      console.error('Error getting stored credentials:', error);
      return null;
    }
  }

  // Validate username format and availability with improved error handling
  async validateUsername(username: string): Promise<UsernameValidationResult> {
    try {
      // Format validation
      const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
      if (!usernameRegex.test(username)) {
        return {
          isValid: false,
          isAvailable: false,
          error: 'Username must be 3-20 characters long and contain only letters, numbers, and underscores'
        };
      }

      // Reserved usernames
      const reservedUsernames = ['admin', 'root', 'system', 'dhikrly', 'support', 'help', 'test', 'demo'];
      if (reservedUsernames.includes(username.toLowerCase())) {
        return {
          isValid: false,
          isAvailable: false,
          error: 'This username is reserved and cannot be used'
        };
      }

      // Check if Firestore is properly configured
      if (!db) {
        console.warn('Firestore not configured, allowing username');
        return {
          isValid: true,
          isAvailable: true
        };
      }

      // Check availability in Firestore with timeout
      const timeoutPromise = new Promise<UsernameValidationResult>((_, reject) => {
        setTimeout(() => reject(new Error('Validation timeout')), 5000); // 5 second timeout
      });

      const validationPromise = (async () => {
        try {
          const usersRef = collection(db, 'users');
          const q = query(usersRef, where('username', '==', username.toLowerCase()));
          const querySnapshot = await getDocs(q);

          if (!querySnapshot.empty) {
            return {
              isValid: true,
              isAvailable: false,
              error: 'This username is already taken'
            };
          }

          return {
            isValid: true,
            isAvailable: true
          };
        } catch (error) {
          console.error('Firestore validation error:', error);
          // If Firestore fails, allow the username but warn the user
          return {
            isValid: true,
            isAvailable: true
          };
        }
      })();

      return await Promise.race([validationPromise, timeoutPromise]);
    } catch (error) {
      console.error('Error validating username:', error);
      if (error instanceof Error && error.message === 'Validation timeout') {
        return {
          isValid: true,
          isAvailable: false,
          error: 'Network timeout. Please check your connection and try again.'
        };
      }
      return {
        isValid: false,
        isAvailable: false,
        error: 'Unable to validate username. Please try again.'
      };
    }
  }

  // Create new user with enhanced error handling and Firebase integration
  async createUser(onboardingData: OnboardingData): Promise<User> {
    try {
      console.log('Creating new user:', onboardingData.username);
      
      // Clear any existing user data first, including welcome popup
      await this.clearAllUserData({ clearWelcomePopup: true });
      
      const userData: UserProfile = {
        username: onboardingData.username.toLowerCase(),
        displayName: onboardingData.displayName.trim(),
        createdAt: new Date().toISOString(),
        lastActive: new Date().toISOString(),
        preferences: {
          dailyTarget: onboardingData.dailyTarget,
          favorites: [],
          streak: 0,
          totalDhikr: 0,
          todayDhikr: 0,
          lastDhikrDate: new Date().toISOString().split('T')[0],
          theme: 'auto',
          notifications: true,
          soundEnabled: true,
          hapticEnabled: true
        }
      };

      console.log('User data to save:', userData);

      // Save to local storage first
      await AsyncStorage.setItem('username', userData.username);
      await AsyncStorage.setItem('displayName', userData.displayName);
      await AsyncStorage.setItem('dailyGoal', userData.preferences.dailyTarget.toString());
      await AsyncStorage.setItem('xp', '0');
      await AsyncStorage.setItem('streak', '0');
      await AsyncStorage.setItem('todayCount', '0');
      await AsyncStorage.setItem('badges', '[]');

      console.log('Saved to local storage');

      // Try to save to Firestore if available
      if (db) {
        try {
          const userRef = doc(db, 'users', userData.username);
          await setDoc(userRef, {
            ...userData,
            createdAt: serverTimestamp(),
            lastActive: serverTimestamp()
          });
          console.log('User created successfully in Firestore');
        } catch (firestoreError) {
          console.warn('Failed to save to Firestore, but user created locally:', firestoreError);
          // Continue with local storage only
        }
      }

      // Convert to User object
      const user: User = {
        ...userData,
        createdAt: new Date(userData.createdAt),
        lastActive: new Date(userData.lastActive)
      };

      this.currentUser = user;
      console.log('User created successfully:', user);
      return user;
    } catch (error) {
      console.error('Error creating user:', error);
      throw new Error('Failed to create user account');
    }
  }

  // Login user with enhanced error handling
  async login(username: string): Promise<User> {
    try {
      console.log('Logging in user:', username);
      // Do NOT clear all user data here. Only update user state.
      // await this.clearAllUserData({ clearWelcomePopup: false });
      
      // Try to get from Firestore first
      if (db) {
        try {
          const userRef = doc(db, 'users', username.toLowerCase());
          const userDoc = await getDoc(userRef);

          if (userDoc.exists()) {
            const userData = userDoc.data() as UserProfile;
            console.log('Found user in Firestore:', userData);
            
            // Update last active
            await updateDoc(userRef, {
              lastActive: serverTimestamp()
            });

            // Save user data to local storage
            await AsyncStorage.setItem('username', userData.username);
            await AsyncStorage.setItem('displayName', userData.displayName);
            await AsyncStorage.setItem('dailyGoal', userData.preferences.dailyTarget.toString());
            await AsyncStorage.setItem('xp', userData.preferences.totalDhikr.toString());
            await AsyncStorage.setItem('streak', userData.preferences.streak.toString());
            await AsyncStorage.setItem('todayCount', userData.preferences.todayDhikr.toString());
            await AsyncStorage.setItem('badges', JSON.stringify(userData.preferences.favorites || []));

            console.log('Saved user data to local storage');

            // Convert to User object
            const user: User = {
              ...userData,
              createdAt: new Date(userData.createdAt),
              lastActive: new Date(userData.lastActive)
            };

            this.currentUser = user;
            console.log('User logged in successfully:', user);
            return user;
          }
        } catch (firestoreError) {
          console.warn('Firestore login failed, trying local storage:', firestoreError);
        }
      }

      // Fallback to local storage
      const credentials = await this.getStoredCredentials();
      if (credentials && credentials.username === username.toLowerCase()) {
        const user: User = {
          username: credentials.username,
          displayName: credentials.displayName,
          createdAt: new Date(),
          lastActive: new Date(),
          preferences: {
            dailyTarget: 10,
            favorites: [],
            streak: 0,
            totalDhikr: 0,
            todayDhikr: 0,
            lastDhikrDate: new Date().toISOString().split('T')[0],
            theme: 'auto',
            notifications: true,
            soundEnabled: true,
            hapticEnabled: true
          }
        };
        this.currentUser = user;
        console.log('User logged in from local storage:', user);
        return user;
      }

      throw new Error('User not found');
    } catch (error) {
      console.error('Error logging in:', error);
      throw error;
    }
  }

  // Get current user with enhanced caching
  async getCurrentUser(): Promise<User | null> {
    try {
      if (this.currentUser) {
        return this.currentUser;
      }

      const credentials = await this.getStoredCredentials();
      if (!credentials) {
        return null;
      }

      return await this.login(credentials.username);
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  // Update user preferences with Firebase sync
  async updatePreferences(preferences: Partial<UserPreferences>): Promise<void> {
    try {
      if (!this.currentUser) {
        throw new Error('No user logged in');
      }

      // Update local user
      this.currentUser.preferences = { ...this.currentUser.preferences, ...preferences };

      // Update Firestore if available
      if (db) {
        try {
          const userRef = doc(db, 'users', this.currentUser.username);
          await updateDoc(userRef, {
            preferences: this.currentUser.preferences,
            lastActive: serverTimestamp()
          });
        } catch (firestoreError) {
          console.warn('Failed to update Firestore preferences:', firestoreError);
        }
      }

      // Update local storage for critical preferences
      if (preferences.dailyTarget !== undefined) {
        await AsyncStorage.setItem('dailyGoal', preferences.dailyTarget.toString());
      }
    } catch (error) {
      console.error('Error updating preferences:', error);
      throw error;
    }
  }

  // Update user data with Firebase sync
  async updateUser(updates: Partial<User>): Promise<void> {
    try {
      if (!this.currentUser) {
        throw new Error('No user logged in');
      }

      // Update local user
      this.currentUser = { ...this.currentUser, ...updates };

      // Update Firestore if available
      if (db) {
        try {
          const userRef = doc(db, 'users', this.currentUser.username);
          const firestoreUpdates: any = { lastActive: serverTimestamp() };
          
          // Only update fields that exist in User interface
          if (updates.displayName) firestoreUpdates.displayName = updates.displayName;
          if (updates.preferences) firestoreUpdates.preferences = updates.preferences;

          await updateDoc(userRef, firestoreUpdates);
        } catch (firestoreError) {
          console.warn('Failed to update Firestore user data:', firestoreError);
        }
      }

      // Update local storage for critical fields
      if (updates.displayName) {
        await AsyncStorage.setItem('displayName', updates.displayName);
      }
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  // Logout user
  async logout(): Promise<void> {
    try {
      this.currentUser = null;
      await AsyncStorage.multiRemove(['username', 'displayName']);
    } catch (error) {
      console.error('Error logging out:', error);
      throw error;
    }
  }

  // Refresh user data from Firestore
  async refreshUser(): Promise<User | null> {
    try {
      if (!this.currentUser) {
        return null;
      }

      if (db) {
        try {
          const userRef = doc(db, 'users', this.currentUser.username);
          const userDoc = await getDoc(userRef);

          if (userDoc.exists()) {
            const userData = userDoc.data() as UserProfile;
            const user: User = {
              ...userData,
              createdAt: new Date(userData.createdAt),
              lastActive: new Date(userData.lastActive)
            };
            this.currentUser = user;
            return user;
          }
        } catch (firestoreError) {
          console.warn('Failed to refresh from Firestore:', firestoreError);
        }
      }

      return this.currentUser;
    } catch (error) {
      console.error('Error refreshing user:', error);
      return null;
    }
  }

  // Get user by username
  async getUserByUsername(username: string): Promise<User | null> {
    try {
      if (!db) {
        return null;
      }

      const userRef = doc(db, 'users', username.toLowerCase());
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        const userData = userDoc.data() as UserProfile;
        return {
          ...userData,
          createdAt: new Date(userData.createdAt),
          lastActive: new Date(userData.lastActive)
        };
      }

      return null;
    } catch (error) {
      console.error('Error getting user by username:', error);
      return null;
    }
  }

  // Check if user exists
  async userExists(username: string): Promise<boolean> {
    try {
      if (!db) {
        return false;
      }

      const userRef = doc(db, 'users', username.toLowerCase());
      const userDoc = await getDoc(userRef);
      return userDoc.exists();
    } catch (error) {
      console.error('Error checking if user exists:', error);
      return false;
    }
  }

  // Clear all user-related data from AsyncStorage
  private async clearAllUserData(options: { clearWelcomePopup?: boolean } = {}): Promise<void> {
    try {
      console.log('Clearing all user data...');
      const keysToRemove = [
        'username',
        'displayName',
        'dailyGoal',
        'xp',
        'streak',
        'todayCount',
        'badges',
        'favorites',
        'totalCompleted',
        'weeklyProgress',
        'daysActive',
        'lastCompletionDate',
        'consecutiveDailyGoalCompletions',
        'lastGoalCompletionDate',
        'lastDailyGoalCelebration',
      ];
      if (options.clearWelcomePopup) {
        keysToRemove.push('has_shown_welcome_popup');
      }
      await AsyncStorage.multiRemove(keysToRemove);
      
      // Clear category progress
      const keys = await AsyncStorage.getAllKeys();
      const categoryKeys = keys.filter(key => key.startsWith('category_progress_'));
      const dhikrKeys = keys.filter(key => key.startsWith('dhikr_progress_'));
      const completedIdsKeys = keys.filter(key => key.startsWith('completedDhikrIds_'));
      
      if (categoryKeys.length > 0) {
        await AsyncStorage.multiRemove(categoryKeys);
        console.log('Cleared category progress keys:', categoryKeys);
      }
      if (dhikrKeys.length > 0) {
        await AsyncStorage.multiRemove(dhikrKeys);
        console.log('Cleared dhikr progress keys:', dhikrKeys);
      }
      if (completedIdsKeys.length > 0) {
        await AsyncStorage.multiRemove(completedIdsKeys);
        console.log('Cleared completed dhikr IDs keys:', completedIdsKeys);
      }
      
      console.log('Successfully cleared all user data');
    } catch (error) {
      console.error('Error clearing user data:', error);
    }
  }
}

export default UserManager; 