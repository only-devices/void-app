// useColors hook - provides theme-aware colors for simplified color system
import {
  colors,
  getThemeColor,
  getBackgroundColor,
  getSurfaceColor,
  getTextColor,
  getBorderColor,
  getButtonColors
} from '../styles/colors'

export const useColors = (isDarkMode: boolean) => {
  return {
    // Direct color access
    colors,

    // Theme-aware utilities
    theme: (lightColor: string, darkColor: string) =>
      getThemeColor(lightColor, darkColor, isDarkMode),

    // Semantic colors
    background: getBackgroundColor(isDarkMode),
    surface: getSurfaceColor(isDarkMode),
    textPrimary: getTextColor(isDarkMode, 'primary'),
    textSecondary: getTextColor(isDarkMode, 'secondary'),
    border: getBorderColor(isDarkMode),

    // Button colors
    buttonPrimary: getButtonColors('primary'),
    buttonSecondary: getButtonColors('secondary'),

    // Navigation colors (always dark purple)
    navigation: colors.navigation,

    // Accent colors (theme-independent)
    gold: colors.gold,
    mint: colors.mint,
    accentGold: colors.accent.gold,
    accentMint: colors.accent.mint,
    accentGoldLight: colors.accent.goldLight,
    accentMintLight: colors.accent.mintLight,

    // Status colors
    success: colors.status.success,
    error: colors.status.error,
    warning: colors.status.warning,
    info: colors.status.info,

    // Gradients
    gradients: colors.gradients,

    // Base colors for direct access
    white: colors.white,
    darkGray: colors.darkGray,
    mediumGray: colors.mediumGray,
    lightGray: colors.lightGray,
    darkPurple: colors.darkPurple,
  }
}

// Simplified button color helper
export const getSimpleButtonColors = (variant: 'primary' | 'secondary' | 'danger' = 'primary') => {
  const variants = {
    primary: colors.button.primary,
    secondary: colors.button.secondary,
    danger: {
      background: colors.status.error.text,
      backgroundHover: '#b91c1c',
      text: colors.white,
    },
  }

  return variants[variant]
}