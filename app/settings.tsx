import React from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity, ScrollView, Image, Platform } from 'react-native';
import { ChevronRight, LogOut, Bell, User, Info, Moon, Sun, Home as HomeIcon, Settings, Shield, Heart } from 'lucide-react-native';
import { useUser } from '../contexts/UserContext';

interface SettingsRowProps {
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  right?: React.ReactNode;
  last?: boolean;
  onPress?: () => void;
  isDarkMode?: boolean;
}

function SettingsRow({ icon, label, subtitle, right, last, onPress, isDarkMode }: SettingsRowProps) {
  return (
    <TouchableOpacity
      style={[
        styles.row,
        isDarkMode && styles.rowDark,
        last && { borderBottomWidth: 0 }
      ]}
      activeOpacity={0.6}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, isDarkMode && styles.iconContainerDark]}>
        {icon}
      </View>
      <View style={styles.textContainer}>
        <Text style={[styles.rowLabel, isDarkMode && styles.rowLabelDark]}>{label}</Text>
        {subtitle && (
          <Text style={[styles.rowSubtitle, isDarkMode && styles.rowSubtitleDark]}>{subtitle}</Text>
        )}
      </View>
      <View style={styles.rowRight}>
        {right || <ChevronRight color={isDarkMode ? "#666" : "#C7C7CC"} size={18} />}
      </View>
    </TouchableOpacity>
  );
}

import { useRouter } from 'expo-router';

export default function SettingsScreen() {
  const userCtx = useUser?.();
  const user = userCtx?.user || { displayName: 'Guest', username: 'guest' };
  const { isDarkMode, setIsDarkMode } = userCtx || { isDarkMode: false, setIsDarkMode: () => {} };
  const [notifications, setNotifications] = React.useState(true);
  const router = useRouter();

  const handleDarkModeToggle = () => {
    setIsDarkMode?.(!isDarkMode);
  };

  return (
    <View style={[styles.container, isDarkMode && styles.containerDark]}>
      {/* Enhanced Header */}
      <View style={[styles.header, isDarkMode && styles.headerDark]}>
        <TouchableOpacity
          style={[styles.homeButton, isDarkMode && styles.homeButtonDark]}
          onPress={() => router.replace('/(tabs)')}
          activeOpacity={0.7}
        >
          <HomeIcon color={isDarkMode ? '#58C9B9' : '#34C759'} size={22} strokeWidth={2.5} />
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, isDarkMode && styles.headerTitleDark]}>Settings</Text>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {/* Premium Profile Card */}
        <View style={[styles.profileCard, isDarkMode && styles.profileCardDark]}>
          <View style={[styles.avatarContainer, isDarkMode && styles.avatarContainerDark]}>
            <Image
              source={{ uri: 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.displayName || 'Guest') + '&background=58C9B9&color=fff&bold=true' }}
              style={styles.avatar}
            />
            <View style={[styles.statusDot, isDarkMode && styles.statusDotDark]} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.displayName, isDarkMode && styles.displayNameDark]}>{user.displayName || 'Guest'}</Text>
            <Text style={[styles.username, isDarkMode && styles.usernameDark]}>@{user.username || 'guest'}</Text>
            <View style={[styles.premiumBadge, isDarkMode && styles.premiumBadgeDark]}>
              <Text style={[styles.premiumText, isDarkMode && styles.premiumTextDark]}>✨ Premium</Text>
            </View>
          </View>
        </View>

        {/* Account Section */}
        <View style={[styles.section, isDarkMode && styles.sectionDark]}>
          <Text style={[styles.sectionTitle, isDarkMode && styles.sectionTitleDark]}>ACCOUNT</Text>
          <View style={[styles.sectionContent, isDarkMode && styles.sectionContentDark]}>
            <SettingsRow 
              icon={<User color="#58C9B9" size={20} strokeWidth={2.5} />} 
              label="Profile & Privacy" 
              subtitle="Manage your account details"
              isDarkMode={isDarkMode}
              last={false} 
            />
            <SettingsRow 
              icon={<Shield color="#FF9F40" size={20} strokeWidth={2.5} />} 
              label="Security" 
              subtitle="Password and authentication"
              isDarkMode={isDarkMode}
              last={false} 
            />
            <SettingsRow 
              icon={<LogOut color="#FF6B6B" size={20} strokeWidth={2.5} />} 
              label="Sign Out" 
              isDarkMode={isDarkMode}
              last={true} 
            />
          </View>
        </View>

        {/* Preferences Section */}
        <View style={[styles.section, isDarkMode && styles.sectionDark]}>
          <Text style={[styles.sectionTitle, isDarkMode && styles.sectionTitleDark]}>PREFERENCES</Text>
          <View style={[styles.sectionContent, isDarkMode && styles.sectionContentDark]}>
            <SettingsRow
              icon={isDarkMode ? <Moon color="#FFD93D" size={20} strokeWidth={2.5} /> : <Sun color="#FF9F40" size={20} strokeWidth={2.5} />}
              label="Dark Mode"
              subtitle="Switch between light and dark themes"
              isDarkMode={isDarkMode}
              right={
                <Switch
                  value={isDarkMode}
                  onValueChange={handleDarkModeToggle}
                  thumbColor={Platform.OS === 'ios' ? undefined : (isDarkMode ? "#58C9B9" : "#fff")}
                  trackColor={{ false: "#E5E5EA", true: "#58C9B9" }}
                  ios_backgroundColor="#E5E5EA"
                  style={styles.switch}
                />
              }
              last={false}
            />
            <SettingsRow
              icon={<Bell color="#58C9B9" size={20} strokeWidth={2.5} />}
              label="Notifications"
              subtitle="Push notifications and reminders"
              isDarkMode={isDarkMode}
              right={
                <Switch
                  value={notifications}
                  onValueChange={setNotifications}
                  thumbColor={Platform.OS === 'ios' ? undefined : (notifications ? "#58C9B9" : "#fff")}
                  trackColor={{ false: "#E5E5EA", true: "#58C9B9" }}
                  ios_backgroundColor="#E5E5EA"
                  style={styles.switch}
                />
              }
              last={true}
            />
          </View>
        </View>

        {/* Support Section */}
        <View style={[styles.section, isDarkMode && styles.sectionDark]}>
          <Text style={[styles.sectionTitle, isDarkMode && styles.sectionTitleDark]}>SUPPORT</Text>
          <View style={[styles.sectionContent, isDarkMode && styles.sectionContentDark]}>
            <SettingsRow 
              icon={<Info color="#007AFF" size={20} strokeWidth={2.5} />} 
              label="About Dhikrly" 
              subtitle="Version, terms, and privacy"
              isDarkMode={isDarkMode}
              last={false} 
            />
            <SettingsRow 
              icon={<Heart color="#FF6B6B" size={20} strokeWidth={2.5} />} 
              label="Rate the App" 
              subtitle="Share your love on the App Store"
              isDarkMode={isDarkMode}
              last={true} 
            />
          </View>
        </View>

        {/* Premium Footer */}
        <View style={styles.footerContainer}>
          <Text style={[styles.footer, isDarkMode && styles.footerDark]}>Dhikrly</Text>
          <Text style={[styles.footerVersion, isDarkMode && styles.footerVersionDark]}>Version 1.0.0</Text>
          <Text style={[styles.footerTagline, isDarkMode && styles.footerTaglineDark]}>Made with ❤️ for mindful living</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  containerDark: {
    backgroundColor: '#000000',
  },
  
  // Header Styles
  header: {
    paddingTop: Platform.OS === 'ios' ? 54 : 44,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: '#F2F2F7',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  headerDark: {
    backgroundColor: '#000000',
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  homeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 44,
    left: 20,
    zIndex: 10,
    backgroundColor: 'rgba(52, 199, 89, 0.08)',
    padding: 8,
    borderRadius: 20,
  },
  homeButtonDark: {
    backgroundColor: 'rgba(88, 201, 185, 0.12)',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    letterSpacing: -0.5,
  },
  headerTitleDark: {
    color: '#FFFFFF',
  },
  
  // Scroll Content
  scrollContent: {
    padding: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  
  // Profile Card
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  profileCardDark: {
    backgroundColor: '#1C1C1E',
    shadowColor: '#000',
    shadowOpacity: 0.3,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 20,
  },
  avatarContainerDark: {},
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3F4F6',
  },
  statusDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#34C759',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  statusDotDark: {
    borderColor: '#1C1C1E',
  },
  profileInfo: {
    flex: 1,
  },
  displayName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  displayNameDark: {
    color: '#FFFFFF',
  },
  username: {
    fontSize: 16,
    color: '#8E8E93',
    marginBottom: 8,
    fontWeight: '500',
  },
  usernameDark: {
    color: '#99999D',
  },
  premiumBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(88, 201, 185, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  premiumBadgeDark: {
    backgroundColor: 'rgba(88, 201, 185, 0.15)',
  },
  premiumText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#58C9B9',
    letterSpacing: 0.2,
  },
  premiumTextDark: {
    color: '#58C9B9',
  },
  
  // Section Styles
  section: {
    marginBottom: 32,
  },
  sectionDark: {},
  sectionTitle: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '600',
    paddingLeft: 16,
    paddingBottom: 8,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sectionTitleDark: {
    color: '#99999D',
  },
  sectionContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  sectionContentDark: {
    backgroundColor: '#1C1C1E',
    shadowOpacity: 0.2,
  },
  
  // Row Styles
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0,0,0,0.04)',
    backgroundColor: 'transparent',
    minHeight: 56,
  },
  rowDark: {
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  iconContainer: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  iconContainerDark: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  textContainer: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 17,
    color: '#000',
    fontWeight: '500',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  rowLabelDark: {
    color: '#FFFFFF',
  },
  rowSubtitle: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '400',
    lineHeight: 16,
  },
  rowSubtitleDark: {
    color: '#99999D',
  },
  rowRight: {
    marginLeft: 12,
  },
  switch: {
    transform: [{ scaleX: 0.9 }, { scaleY: 0.9 }],
  },
  
  // Footer Styles
  footerContainer: {
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 24,
  },
  footer: {
    fontSize: 18,
    fontWeight: '700',
    color: '#58C9B9',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  footerDark: {
    color: '#58C9B9',
  },
  footerVersion: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '500',
    marginBottom: 8,
  },
  footerVersionDark: {
    color: '#99999D',
  },
  footerTagline: {
    fontSize: 13,
    color: '#C7C7CC',
    fontWeight: '400',
    textAlign: 'center',
    letterSpacing: 0.1,
  },
  footerTaglineDark: {
    color: '#666669',
  },
});