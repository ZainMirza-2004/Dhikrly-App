export interface UserPreferences {
  dailyTarget: number;
  favorites: string[];
  streak: number;
  totalDhikr: number;
  todayDhikr: number;
  lastDhikrDate: string;
  theme: 'light' | 'dark' | 'auto';
  notifications: boolean;
  soundEnabled: boolean;
  hapticEnabled: boolean;
}

export interface User {
  username: string;
  displayName: string;
  createdAt: Date;
  preferences: UserPreferences;
  lastActive: Date;
}

export interface UserProfile {
  username: string;
  displayName: string;
  createdAt: string;
  preferences: UserPreferences;
  lastActive: string;
}

export interface OnboardingData {
  displayName: string;
  username: string;
  dailyTarget: number;
}

export interface UserContextType {
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  isLoading: boolean;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
  isOnboarded: boolean;
  setIsOnboarded: React.Dispatch<React.SetStateAction<boolean>>;
  isDarkMode: boolean;
  setIsDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
  login: (username: string) => Promise<void>;
  logout: () => Promise<void>;
}

export interface UsernameValidationResult {
  isValid: boolean;
  isAvailable: boolean;
  error?: string;
}

export interface OnboardingStep {
  id: string;
  title: string;
  subtitle: string;
  isComplete: boolean;
}   