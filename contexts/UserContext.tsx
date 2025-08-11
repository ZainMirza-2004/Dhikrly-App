import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserContextType, User, UserPreferences } from '../types/user';
import { 
  isOnboarded as isOnboardedWrapper, 
  getCurrentUser, 
  loginUser, 
  logoutUser, 
  updateUser as updateUserWrapper, 
  updatePreferences as updatePreferencesWrapper, 
  refreshUser as refreshUserWrapper 
} from '../utils/userManagerWrapper';
import AsyncStorage from '@react-native-async-storage/async-storage';

const UserContext = createContext<UserContextType | undefined>(undefined);

interface UserProviderProps {
  children: ReactNode;
}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true); // Default to dark mode

  // Initialize user state on app start
  useEffect(() => {
    initializeUser();
  }, []);

  const initializeUser = async () => {
    try {
      setIsLoading(true);
      
      // Check if user is onboarded
      const onboarded = await isOnboardedWrapper();
      setIsOnboarded(onboarded);

      if (onboarded) {
        // Try to get current user
        const currentUser = await getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
        } else {
          // User data corrupted, reset onboarding
          setIsOnboarded(false);
          await logoutUser();
        }
      }
      // Check dark mode preference
      const darkMode = await AsyncStorage.getItem('isDarkMode');
      if (darkMode !== null) {
        setIsDarkMode(JSON.parse(darkMode));
      } else {
        setIsDarkMode(true); // Default to dark mode
      }
    } catch (error) {
      console.error('Error initializing user:', error);
      setIsOnboarded(false);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username: string) => {
    try {
      setIsLoading(true);
      // Clear current user state first
      setUser(null);
      setIsOnboarded(false);
      
      const loggedInUser = await loginUser(username);
      setUser(loggedInUser);
      setIsOnboarded(true);
    } catch (error) {
      console.error('Error logging in:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);
      await logoutUser();
      setUser(null);
      setIsOnboarded(false);
    } catch (error) {
      console.error('Error logging out:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const updateUser = async (updates: Partial<User>) => {
    try {
      await updateUserWrapper(updates);
      if (user) {
        setUser({ ...user, ...updates });
      }
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  };

  const updatePreferences = async (preferences: Partial<UserPreferences>) => {
    try {
      await updatePreferencesWrapper(preferences);
      if (user) {
        setUser({
          ...user,
          preferences: { ...user.preferences, ...preferences }
        });
      }
    } catch (error) {
      console.error('Error updating preferences:', error);
      throw error;
    }
  };

  const refreshUser = async () => {
    try {
      setIsLoading(true);
      const refreshedUser = await refreshUserWrapper();
      if (refreshedUser) {
        setUser(refreshedUser);
      }
    } catch (error) {
      console.error('Error refreshing user:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const value: UserContextType = {
    user,
    setUser,
    isLoading,
    setIsLoading,
    isOnboarded,
    setIsOnboarded,
    isDarkMode,
    setIsDarkMode,
    login,
    logout
  };

  return (
    <UserContext.Provider value={{ user, setUser, isLoading, setIsLoading, isOnboarded, setIsOnboarded, isDarkMode, setIsDarkMode, login, logout }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}; 