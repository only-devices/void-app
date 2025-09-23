import React from 'react'

// Optimized SVG patterns inspired by currency guilloche designs
export const GuillocheBackground: React.FC<{ 
  variant?: 'primary' | 'secondary' | 'accent'
  opacity?: number
}> = ({ variant = 'primary', opacity = 0.05 }) => {
  const getColors = () => {
    switch (variant) {
      case 'primary':
        return ['rgb(163,163,255)', 'rgb(139,139,249)', 'rgb(115,115,237)']
      case 'secondary':
        return ['rgb(81,210,251)', 'rgb(13,173,242)', 'rgb(14,148,216)']
      case 'accent':
        return ['rgb(66,240,205)', 'rgb(16,209,183)', 'rgb(11,162,153)']
      default:
        return ['rgb(163,163,255)', 'rgb(139,139,249)', 'rgb(115,115,237)']
    }
  }

  const colors = getColors()

  return (
    <div className="fixed inset-0 pointer-events-none" style={{ opacity }}>
      <svg 
        width="100%" 
        height="100%" 
        viewBox="0 0 1200 800" 
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          {/* Complex Guilloche Pattern */}
          <pattern 
            id="guilloche-primary" 
            x="0" y="0" 
            width="100" height="100" 
            patternUnits="userSpaceOnUse"
          >
            <circle 
              cx="50" cy="50" r="45" 
              fill="none" 
              stroke={colors[0]} 
              strokeWidth="0.5" 
              opacity="0.3"
            />
            <circle 
              cx="50" cy="50" r="30" 
              fill="none" 
              stroke={colors[1]} 
              strokeWidth="0.3" 
              opacity="0.5"
            />
            <circle 
              cx="50" cy="50" r="15" 
              fill="none" 
              stroke={colors[2]} 
              strokeWidth="0.2" 
              opacity="0.7"
            />
          </pattern>

          {/* Intricate Spiral Pattern */}
          <pattern 
            id="guilloche-spiral" 
            x="0" y="0" 
            width="80" height="80" 
            patternUnits="userSpaceOnUse"
          >
            <path 
              d="M40,5 Q70,20 60,40 Q50,60 30,50 Q10,40 20,20 Q30,5 40,5" 
              fill="none" 
              stroke={colors[0]} 
              strokeWidth="0.4" 
              opacity="0.4"
            />
            <path 
              d="M40,15 Q55,25 50,40 Q45,55 30,50 Q15,45 20,30 Q25,15 40,15" 
              fill="none" 
              stroke={colors[1]} 
              strokeWidth="0.3" 
              opacity="0.6"
            />
          </pattern>

          {/* Wave Pattern */}
          <pattern 
            id="guilloche-waves" 
            x="0" y="0" 
            width="120" height="40" 
            patternUnits="userSpaceOnUse"
          >
            <path 
              d="M0,20 Q30,5 60,20 Q90,35 120,20" 
              fill="none" 
              stroke={colors[0]} 
              strokeWidth="0.5" 
              opacity="0.3"
            />
            <path 
              d="M0,20 Q30,10 60,20 Q90,30 120,20" 
              fill="none" 
              stroke={colors[1]} 
              strokeWidth="0.3" 
              opacity="0.5"
            />
          </pattern>

          {/* Holographic Shimmer Effect */}
          <linearGradient id="holographic-shimmer" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors[0]} stopOpacity="0.1">
              <animate attributeName="stop-opacity" values="0.1;0.3;0.1" dur="3s" repeatCount="indefinite" />
            </stop>
            <stop offset="50%" stopColor={colors[1]} stopOpacity="0.2">
              <animate attributeName="stop-opacity" values="0.2;0.5;0.2" dur="3s" repeatCount="indefinite" />
            </stop>
            <stop offset="100%" stopColor={colors[2]} stopOpacity="0.1">
              <animate attributeName="stop-opacity" values="0.1;0.3;0.1" dur="3s" repeatCount="indefinite" />
            </stop>
          </linearGradient>
        </defs>

        {/* Background base */}
        <rect width="100%" height="100%" fill="url(#holographic-shimmer)" />
        
        {/* Layer multiple patterns for complexity */}
        <g opacity="0.6">
          <rect width="100%" height="100%" fill="url(#guilloche-primary)" />
        </g>
        <g opacity="0.4" transform="rotate(45 600 400)">
          <rect width="100%" height="100%" fill="url(#guilloche-spiral)" />
        </g>
        <g opacity="0.3" transform="rotate(-30 600 400)">
          <rect width="100%" height="100%" fill="url(#guilloche-waves)" />
        </g>
      </svg>
    </div>
  )
}

// Smaller decorative pattern for cards and components
export const GuillocheCard: React.FC<{ 
  className?: string
  variant?: 'primary' | 'secondary' | 'accent'
}> = ({ className = '', variant = 'primary' }) => {
  const getColors = () => {
    switch (variant) {
      case 'primary':
        return ['rgb(163,163,255)', 'rgb(139,139,249)']
      case 'secondary':
        return ['rgb(81,210,251)', 'rgb(13,173,242)']
      case 'accent':
        return ['rgb(66,240,205)', 'rgb(16,209,183)']
      default:
        return ['rgb(163,163,255)', 'rgb(139,139,249)']
    }
  }

  const colors = getColors()

  return (
    <div className={`relative ${className}`}>
      <svg 
        className="absolute inset-0 w-full h-full" 
        viewBox="0 0 200 100" 
        preserveAspectRatio="none"
        style={{ opacity: 0.1 }}
      >
        <defs>
          <pattern 
            id={`card-guilloche-${variant}`} 
            x="0" y="0" 
            width="50" height="50" 
            patternUnits="userSpaceOnUse"
          >
            <circle 
              cx="25" cy="25" r="20" 
              fill="none" 
              stroke={colors[0]} 
              strokeWidth="0.5"
            />
            <circle 
              cx="25" cy="25" r="12" 
              fill="none" 
              stroke={colors[1]} 
              strokeWidth="0.3"
            />
          </pattern>
        </defs>
        <rect 
          width="100%" 
          height="100%" 
          fill={`url(#card-guilloche-${variant})`} 
        />
      </svg>
    </div>
  )
}