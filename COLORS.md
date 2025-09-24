# Deficit App Color System

A comprehensive, standardized color palette for consistent design across all components.

## Overview

The color system provides:
- **Named colors** instead of hardcoded hex values
- **Theme-aware colors** that automatically adapt to light/dark mode
- **Semantic color meanings** (primary, success, error, etc.)
- **CSS variables** for easy styling
- **TypeScript utilities** for programmatic use

## Usage Methods

### 1. CSS Variables (Recommended for CSS/SCSS)

```css
.my-component {
  background: var(--color-primary-600);
  color: var(--color-neutral-white);
  border: 1px solid var(--color-neutral-200);
  box-shadow: var(--shadow-md);
}

/* Theme-aware variables */
.card {
  background: var(--color-card-background);
  border: 1px solid var(--color-card-border);
  color: var(--color-text-primary);
}
```

### 2. TypeScript Hook (Recommended for React Components)

```tsx
import { useColors } from '../hooks/useColors'

function MyComponent() {
  const [isDarkMode, setIsDarkMode] = useState(false)
  const colors = useColors(isDarkMode)

  return (
    <div style={{
      background: colors.surface,
      color: colors.text.primary,
      border: `1px solid ${colors.border}`
    }}>
      <button style={{
        background: colors.primary,
        color: colors.colors.neutral.white
      }}>
        Primary Button
      </button>
    </div>
  )
}
```

### 3. Direct Import (For Constants)

```tsx
import { colors } from '../styles/colors'

const myStyle = {
  background: colors.primary[600],
  boxShadow: colors.shadows.md
}
```

## Color Categories

### Primary Brand Colors
- `primary[50-900]` - Main brand blues and purples
- Usage: Buttons, links, focus states, brand elements

### Secondary Colors
- `secondary[50-900]` - Cyan/turquoise accent colors
- Usage: Highlights, secondary buttons, decorative elements

### Accent Colors
- `accent.mint` - Mint green (#41EFCB)
- `accent.gold` - Gold yellow (#F9DC4E)
- `accent.lime` - Lime green (#7AEF43)
- `accent.coral` - Coral red (#FF6B6B)
- `accent.lavender` - Light purple (#EE99FF)
- `accent.sky` - Sky blue (#51D2FB)

### Neutral Colors
- `neutral[50-900]` - Grays from light to dark
- `neutral.white` / `neutral.black` - Pure white/black
- Usage: Text, borders, backgrounds, surfaces

### Status Colors
- `status.success` - Green for success states
- `status.error` - Red for errors and warnings
- `status.warning` - Orange/yellow for warnings
- `status.info` - Blue for informational messages

### Dark Mode Colors
- `dark.bg` - Main dark background
- `dark.surface` - Card/component backgrounds
- `dark.text` - Primary text in dark mode
- `dark.textSecondary` - Secondary text
- `dark.border` - Borders in dark mode

## Theme-Aware Usage

### Automatic CSS Variables
The system automatically switches colors based on the `.dark` class:

```css
/* Automatically switches between light/dark */
.my-card {
  background: var(--color-card-background);
  color: var(--color-text-primary);
}
```

### Manual Theme Switching in TypeScript
```tsx
const colors = useColors(isDarkMode)

const cardStyle = {
  background: colors.card.background, // Automatically light/dark
  color: colors.text.primary,         // Automatically light/dark
  border: `1px solid ${colors.border}`
}
```

## Common Patterns

### Buttons
```tsx
// Primary button
const buttonColors = useColors(isDarkMode)
<button style={{
  background: buttonColors.primary,
  color: colors.colors.neutral.white,
  ':hover': { background: buttonColors.primaryHover }
}}>

// Using utility function
import { buttonColors } from '../hooks/useColors'
const btnStyle = buttonColors(isDarkMode, 'primary')
```

### Cards
```tsx
const colors = useColors(isDarkMode)
<div style={{
  background: colors.card.background,
  border: `1px solid ${colors.card.border}`,
  boxShadow: colors.shadow
}}>
```

### Status Indicators
```tsx
<div style={{ color: colors.success }}>✓ Success</div>
<div style={{ color: colors.error }}>✗ Error</div>
<div style={{ color: colors.warning }}>⚠ Warning</div>
```

## Migration Guide

### From Hardcoded Colors
```tsx
// ❌ Before
background: '#2563eb'
color: '#ffffff'
border: '1px solid #e5e7eb'

// ✅ After
background: colors.primary[600]
color: colors.neutral.white
border: `1px solid ${colors.neutral[200]}`

// ✅ Even better (theme-aware)
background: colors.primary
color: colors.colors.neutral.white
border: `1px solid ${colors.border}`
```

### From Individual Color Variables
```tsx
// ❌ Before
const primaryBlue = '#2563eb'
const lightGray = '#f3f4f6'
const darkText = '#111827'

// ✅ After
import { colors } from '../styles/colors'
// Use colors.primary[600], colors.neutral[100], colors.neutral[900]
```

## File Structure

```
styles/
├── colors.ts           # Main color definitions & utilities
├── variables.css       # CSS custom properties
└── README.md          # This documentation

hooks/
└── useColors.ts       # React hook for theme-aware colors

app/
└── globals.css        # Imports variables.css
```

## Best Practices

1. **Always use named colors** instead of hex values
2. **Use theme-aware utilities** when components support dark mode
3. **Prefer CSS variables** for static styles
4. **Use TypeScript hooks** for dynamic/conditional styles
5. **Test in both light and dark modes**
6. **Use semantic color names** (primary, success, error) over descriptive names (blue, green, red)

## Examples

See `components/PlaidLinkModal.tsx` for a complete example of migrating from hardcoded colors to the new system.

## Migration Tools

### Finding Hardcoded Colors
```bash
# Find all hardcoded colors in the codebase
node scripts/find-hardcoded-colors.js
```

### Interactive Migration (Recommended)
```bash
# Migrate a specific file with guided prompts
node scripts/migrate-colors.js components/MyComponent.tsx
```
The interactive tool will:
- Show each hardcoded color in context
- Suggest appropriate color system replacements
- Allow you to confirm, customize, or skip each replacement
- Automatically add necessary imports

### Batch Migration (Safe Colors Only)
```bash
# Automatically replace obvious/safe color mappings
node scripts/migrate-all-colors.js
```
This handles safe replacements like:
- `#ffffff` → `colorSystem.colors.neutral.white`
- Standard shadows → `colorSystem.colors.shadows.md`
- Known accent colors → `colorSystem.colors.accent.mint`

### Migration Strategy
1. **Start with batch migration** - handles ~30% of colors automatically
2. **Use interactive migration** for remaining files - ensures correct semantic choices
3. **Check progress** - run find-hardcoded-colors.js to track remaining work

## Extending the System

To add new colors:

1. Add to `styles/colors.ts`
2. Add corresponding CSS variables to `styles/variables.css`
3. Update TypeScript types and utilities in `hooks/useColors.ts`
4. Add to migration scripts' `commonMappings`
5. Update this documentation