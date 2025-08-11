# Arabic Text Rendering Improvements

This document outlines the implementation of proper Arabic text rendering with diacritics (harakat) in the React Native Expo app.

## Overview

The app now supports proper Arabic text rendering with:
- ✅ Correct letter shaping and joining
- ✅ Proper diacritic (harakat) placement
- ✅ Bidirectional text support
- ✅ Right-to-left (RTL) text direction
- ✅ Optimized font for Arabic diacritics

## Implementation Details

### 1. Dependencies Added

```bash
npm install @expo-google-fonts/scheherazade-new arabic-reshaper bidi-js
```

- **Scheherazade New**: Font optimized for Arabic text with diacritics
- **arabic-reshaper**: Handles letter joining and shaping
- **bidi-js**: Manages bidirectional text ordering

### 2. Font Configuration

Updated `app/_layout.tsx` to include Scheherazade New font:

```typescript
import { ScheherazadeNew_400Regular } from '@expo-google-fonts/scheherazade-new';

const [fontsLoaded, fontError] = useFonts({
  // ... existing fonts
  'ScheherazadeNew_400Regular': ScheherazadeNew_400Regular,
});
```

### 3. Utility Functions

Created `utils/arabicText.ts` with helper functions:

- `shapeArabic(text)`: Reshapes Arabic text for proper rendering
- `processArabicText(text)`: Processes and normalizes Arabic text
- `getArabicFontFamily()`: Returns the appropriate font family
- `getArabicTextStyle()`: Returns style properties for Arabic text

### 4. ArabicText Component

Created a reusable `components/ArabicText.tsx` component:

```typescript
<ArabicText 
  size={24} 
  color="#2E7D32" 
  weight="normal" 
  align="right"
>
  اللَّهُمَّ أَنْتَ رَبِّي
</ArabicText>
```

## Usage Examples

### Basic Usage

```typescript
import ArabicText from '@/components/ArabicText';

// Simple Arabic text
<ArabicText>اللَّهُمَّ أَنْتَ رَبِّي</ArabicText>

// With custom styling
<ArabicText 
  size={20} 
  color="#2E7D32" 
  align="center"
>
  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
</ArabicText>
```

### Replacing Existing Text Components

**Before:**
```typescript
<Text style={styles.dhikrArabic}>
  {dhikr.arabic}
</Text>
```

**After:**
```typescript
<ArabicText size={24} color="#2E7D32">
  {dhikr.arabic}
</ArabicText>
```

## Demo Screen

Access the demo screen at `/demo-arabic` to see:
- Basic Arabic text rendering
- Text with diacritics (harakat)
- Different font sizes
- Text alignment options
- Complex diacritic examples

## Technical Features

### Font Optimization
- **Scheherazade New**: Specifically designed for Arabic text
- **Diacritic Support**: Proper stacking and placement of harakat
- **Letter Joining**: Automatic connection of Arabic letters

### Text Processing
- **Letter Shaping**: Converts isolated letters to proper forms
- **Diacritic Positioning**: Ensures correct placement of marks
- **Bidirectional Support**: Handles RTL text direction

### Performance
- **Efficient Processing**: Minimal overhead for text rendering
- **Fallback Handling**: Graceful degradation if processing fails
- **Memory Optimized**: Lightweight implementation

## Migration Guide

### Step 1: Update Existing Arabic Text

Replace all Arabic text components with the new `ArabicText` component:

```typescript
// Find all instances of Arabic text
<Text style={styles.arabicText}>{arabicContent}</Text>

// Replace with
<ArabicText size={18} color="#2E7D32">
  {arabicContent}
</ArabicText>
```

### Step 2: Remove Old Styles

Remove Arabic-specific styles from StyleSheet:

```typescript
// Remove these styles
dhikrArabic: {
  fontSize: 24,
  fontFamily: 'Amiri-Regular',
  color: '#2E7D32',
  textAlign: 'right',
  lineHeight: 30,
  marginBottom: 20,
  paddingTop: 2,
},
```

### Step 3: Test Rendering

Test the app to ensure:
- Diacritics appear correctly
- Letters join properly
- Text direction is correct
- No performance issues

## Troubleshooting

### Common Issues

1. **Font Not Loading**
   - Ensure Scheherazade New is properly imported
   - Check font loading in `_layout.tsx`

2. **Diacritics Not Showing**
   - Verify text contains proper Unicode diacritics
   - Check font family is applied correctly

3. **Performance Issues**
   - Monitor text processing overhead
   - Consider caching processed text for repeated use

### Debug Mode

Enable debug logging in `utils/arabicText.ts`:

```typescript
console.log('Original text:', text);
console.log('Processed text:', processedText);
```

## Future Enhancements

- [ ] Add support for more Arabic fonts
- [ ] Implement text caching for performance
- [ ] Add support for Arabic numerals
- [ ] Optimize for different screen densities
- [ ] Add support for Arabic calligraphy styles

## References

- [Scheherazade New Font](https://fonts.google.com/specimen/Scheherazade+New)
- [Arabic Reshaper Documentation](https://github.com/arabic-tools/arabic-reshaper)
- [Bidi-js Documentation](https://github.com/behdad/bidi-js)
- [React Native Text Documentation](https://reactnative.dev/docs/text) 