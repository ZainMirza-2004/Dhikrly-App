// Arabic text utilities for React Native (Expo)
// No reshaping or bidi-js needed; rely on font and Unicode

/**
 * Processes Arabic text for display with proper formatting
 * @param text - The Arabic text to be processed
 * @returns Processed text ready for display
 */
export const processArabicText = (text: string): string => {
  if (!text || typeof text !== 'string') return '';
  return text.trim();
};

export const getArabicFontFamily = () => 'ScheherazadeNew_400Regular';

export const getArabicTextStyle = () => ({
  fontFamily: getArabicFontFamily(),
  writingDirection: 'rtl' as const,
  textAlign: 'right' as const,
  direction: 'rtl' as const,
});

/**
 * Demo function to test Arabic text rendering
 * @returns Sample Arabic text with diacritics
 */
export const getDemoArabicText = (): string => {
  return 'اللَّهُمَّ أَنْتَ رَبِّي لاَ إِلَهَ إِلاَّ أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لاَ يَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ';
}; 