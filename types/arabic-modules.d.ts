declare module 'arabic-reshaper' {
  /**
   * Reshapes Arabic text for proper letter joining and diacritic placement
   * @param text - The Arabic text to be reshaped
   * @returns Properly shaped Arabic text
   */
  export function reshape(text: string): string;
}

declare module 'bidi-js' {
  /**
   * Processes bidirectional text for proper rendering
   * @param text - The text to be processed
   * @returns Text with proper bidirectional ordering
   */
  export function getBidiText(text: string): string;
} 