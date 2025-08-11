import UserManager from './UserManager';
import { UsernameValidationResult, OnboardingData, User, UserPreferences } from '../types/user';

// Wrapper functions to avoid TypeScript issues
export const validateUsername = async (username: string): Promise<UsernameValidationResult> => {
  return UserManager.getInstance().validateUsername(username);
};

export const createUser = async (onboardingData: OnboardingData): Promise<User> => {
  return UserManager.getInstance().createUser(onboardingData);
};

export const loginUser = async (username: string): Promise<User> => {
  return UserManager.getInstance().login(username);
};

export const isOnboarded = async (): Promise<boolean> => {
  return UserManager.getInstance().isOnboarded();
};

export const getCurrentUser = async (): Promise<User | null> => {
  return UserManager.getInstance().getCurrentUser();
};

export const updateUser = async (updates: Partial<User>): Promise<void> => {
  return UserManager.getInstance().updateUser(updates);
};

export const updatePreferences = async (preferences: Partial<UserPreferences>): Promise<void> => {
  return UserManager.getInstance().updatePreferences(preferences);
};

export const logoutUser = async (): Promise<void> => {
  return UserManager.getInstance().logout();
};

export const refreshUser = async (): Promise<User | null> => {
  return UserManager.getInstance().refreshUser();
}; 