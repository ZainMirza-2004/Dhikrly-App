import React from 'react';
import { Text, TextProps, View } from 'react-native';
import { processArabicText, getArabicFontFamily } from '@/utils/arabicText';

interface ArabicTextProps extends TextProps {
  children: string;
  size?: number;
  color?: string;
  weight?: 'normal' | 'bold';
  style?: any;
}

/**
 * ArabicText Component
 * 
 * Renders Arabic text with correct font, right alignment, and RTL direction.
 * No JS reshaping is needed; font handles all shaping/diacritics.
 */
export const ArabicText: React.FC<ArabicTextProps> = ({
  children,
  size = 24,
  color = '#000000',
  weight = 'normal',
  style,
  ...props
}) => {
  const processedText = processArabicText(children);

  // Split on 2 or more newlines for visual separation
  const parts = processedText.split(/\n{2,}/);

  return (
    <View style={{ flexDirection: 'column' }}>
      {parts.map((part, idx) => (
        <Text
          key={idx}
          style={[
            {
              fontFamily: getArabicFontFamily(),
              fontSize: size,
              color,
              fontWeight: weight,
              lineHeight: size * 2,
              textAlign: 'right',
              writingDirection: 'rtl',
              direction: 'rtl',
              marginBottom: idx < parts.length - 1 ? size * 3 : 0, // Force large space between blocks
            },
            style,
          ]}
          {...props}
        >
          {part.trim()}
        </Text>
      ))}
    </View>
  );
};

export default ArabicText;