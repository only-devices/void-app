// Simplified Color System - Color-Blind Friendly
// Basic palette with clear semantic naming

export const colors = {
  // Base Colors
  white: '#ffffff',
  darkGray: '#1a1a1a',
  mediumGray: '#6b7280',
  lightGray: '#e5e7eb',
  darkPurple: '#4c1d95',

  // Accent Colors
  gold: '#F59E0B',
  mint: '#10B981',

  // Semantic Mappings
  background: {
    light: '#ffffff',
    dark: '#1a1a1a',
  },

  surface: {
    light: '#ffffff',
    dark: '#374151',
  },

  navigation: {
    background: '#4c1d95',
    text: '#ffffff',
  },

  text: {
    primary: {
      light: '#1a1a1a',
      dark: '#ffffff',
    },
    secondary: {
      light: '#6b7280',
      dark: '#d1d5db',
    },
  },

  border: {
    light: '#e5e7eb',
    dark: '#4b5563',
  },

  button: {
    primary: {
      background: '#4c1d95',
      backgroundHover: '#3b1574',
      text: '#ffffff',
    },
    secondary: {
      background: '#f3f4f6',
      backgroundHover: '#e5e7eb',
      text: '#1a1a1a',
    },
  },

  accent: {
    gold: '#F59E0B',
    goldLight: '#FCD34D',
    mint: '#10B981',
    mintLight: '#6EE7B7',
  },

  status: {
    success: {
      background: '#D1FAE5',
      text: '#03ac74ff',
      border: '#6EE7B7',
    },
    error: {
      background: '#FEE2E2',
      text: '#dd3333ff',
      border: '#FECACA',
    },
    warning: {
      background: '#FEF3C7',
      text: '#D97706',
      border: '#FCD34D',
    },
    info: {
      background: '#DBEAFE',
      text: '#1E40AF',
      border: '#93C5FD',
    },
  },

  overlay: {
    backdrop: 'rgba(26, 26, 26, 0.5)',
    modal: 'rgba(26, 26, 26, 0.3)',
  },

  // Gradients
  gradients: {
    navigation: 'linear-gradient(135deg, #4c1d95 0%, #3b1574 100%)',
    accent: 'linear-gradient(135deg, #F59E0B 0%, #10B981 100%)',
  },
} as const

// Utility functions for theme-aware colors
export const getThemeColor = (lightColor: string, darkColor: string, isDarkMode: boolean) => {
  return isDarkMode ? darkColor : lightColor
}

export const getBackgroundColor = (isDarkMode: boolean) =>
  isDarkMode ? colors.background.dark : colors.background.light

export const getSurfaceColor = (isDarkMode: boolean) =>
  isDarkMode ? colors.surface.dark : colors.surface.light

export const getTextColor = (isDarkMode: boolean, variant: 'primary' | 'secondary' = 'primary') =>
  isDarkMode ? colors.text[variant].dark : colors.text[variant].light

export const getBorderColor = (isDarkMode: boolean) =>
  isDarkMode ? colors.border.dark : colors.border.light

export const getButtonColors = (variant: 'primary' | 'secondary' = 'primary') => colors.button[variant]

// Export simplified color categories
export const {
  white,
  darkGray,
  mediumGray,
  lightGray,
  darkPurple,
  gold,
  mint,
  background,
  surface,
  navigation,
  text,
  border,
  button,
  accent,
  status,
  overlay,
  gradients,
} = colors