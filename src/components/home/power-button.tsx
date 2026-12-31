import { PowerSettingsNewRounded } from '@mui/icons-material'
import {
  ButtonBase,
  CircularProgress,
  keyframes,
  type Theme,
} from '@mui/material'
import { type ReactNode, useId } from 'react'

import {
  CORAL,
  INK,
  ORANGE,
  YELLOW,
  brandColor,
  isLightTheme,
  reducedMotion,
} from '@/components/home/pewpew-ui'

export type PowerButtonTone =
  | 'idle'
  | 'busy'
  | 'connected'
  | 'warning'
  | 'failed'
  | 'unavailable'

interface PowerButtonProps {
  tone: PowerButtonTone
  label: ReactNode
  disabled?: boolean
  // Shows a spinner instead of the power icon (connecting, loading routes…).
  spinning?: boolean
  // Smaller button when connecting is not the next step (e.g. plan expired).
  compact?: boolean
  onClick?: () => void
}

// The logo, as two shapes so the cat can move behind the cloud. Same paths as
// assets/pewpew-logo.svg; the outline is a wider stroke behind each fill.
const CLOUD =
  'M1034 1003C1187 961 1156 712 1006 706C986 705 987 706 987 691C981 553 844 474 710 531C641 560 579 625 554 693C549 708 543 710 533 702C435 624 290 660 255 769C251 782 252 781 235 782C99 789 71 984 205 1003Z'
const HEAD =
  'M801 642C807 564 806 559 781 462C774 439 755 410 735 391C725 382 725 381 723 370C714 301 687 239 659 227C631 214 586 251 550 316C539 336 538 336 519 335C469 333 411 346 355 371C346 375 339 377 337 377C334 377 335 378 309 360C249 320 204 310 182 331C158 357 152 417 169 484C173 502 174 501 166 515C132 575 126 650 158 708C172 733 186 748 210 764C262 798 330 804 475 804C640 804 780 790 801 642Z'

// Asleep behind the cloud until the connection is up.
const DOZE = 'translateY(62px)'

const peek = keyframes`
  0%, 100% { transform: ${DOZE}; }
  50% { transform: translateY(0); }
`

const pillColor = (theme: Theme, tone: PowerButtonTone) => {
  switch (tone) {
    case 'connected':
      // Green belongs to the status above; this button ends the connection.
      return '#fff3e2'
    case 'busy':
    case 'warning':
      return YELLOW
    case 'failed':
      return CORAL
    case 'unavailable':
      return isLightTheme(theme) ? '#eee3d5' : '#d8cabb'
    default:
      return ORANGE
  }
}

// The connect button is the logo itself: the cloud carries the label, and the
// cat behind it sleeps, peeks out while connecting and wakes up once connected.
export const PowerButton = ({
  tone,
  label,
  disabled = false,
  spinning = false,
  compact = false,
  onClick,
}: PowerButtonProps) => {
  const awake = tone === 'connected' || tone === 'warning'
  const id = useId()

  return (
    <ButtonBase
      disableRipple
      disabled={disabled}
      onClick={onClick}
      data-tone={tone}
      className="pewpew-power"
      sx={(theme) => ({
        position: 'relative',
        flexShrink: 0,
        width: compact ? 164 : { xs: 200, sm: 216 },
        // Only the drawing itself reacts, not the empty corners around it.
        pointerEvents: 'none',
        '&:not(.Mui-disabled) :is(.pp-pill, path, circle)': {
          pointerEvents: 'auto',
        },
        borderRadius: '40px',
        color: INK,

        // Doubled class so it outranks the shell-wide :focus-visible rule.
        '&.Mui-focusVisible.Mui-focusVisible': {
          outline: `2.5px solid ${brandColor(theme)} !important`,
          outlineOffset: '4px',
        },
        // Ink on paper; on the dark card a darker gap keeps the shapes apart.
        '--pp-outline': isLightTheme(theme) ? INK : '#120e0b',
        '& svg.pp-art': {
          display: 'block',
          width: '100%',
          stroke: INK,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        '& .pp-cat': {
          transform: awake ? 'none' : DOZE,
          transition: 'transform 420ms cubic-bezier(0.34, 1.5, 0.64, 1)',
          animation:
            tone === 'busy' ? `${peek} 1.3s ease-in-out infinite` : 'none',
        },
        '&:hover:not(.Mui-disabled) .pp-cat': {
          transform: awake ? 'none' : 'translateY(34px)',
        },
        '&:hover:not(.Mui-disabled) .pp-pill': { filter: 'brightness(1.06)' },
        '&:active .pp-pill': {
          transform: 'translate(-50%, 2px)',
          boxShadow: `0 1px 0 ${INK} !important`,
        },
        '& .pp-fur': {
          filter: tone === 'unavailable' ? 'saturate(0.3)' : 'none',
          transition: 'filter 240ms ease',
        },
        '& .pp-outline': {
          fill: 'var(--pp-outline)',
          stroke: 'var(--pp-outline)',
          strokeWidth: isLightTheme(theme) ? 108 : 84,
        },
        '& .pp-cloud-top': {
          stopColor: isLightTheme(theme) ? '#ffffff' : '#fdf3e6',
        },
        '& .pp-cloud-base': {
          stopColor: isLightTheme(theme) ? '#f6eadb' : '#e2d0bb',
        },
        '& .pp-pill': {
          position: 'absolute',
          left: '50%',
          bottom: '9.5%',
          transform: 'translateX(-50%)',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.75,
          minWidth: compact ? 96 : 124,
          maxWidth: '78%',
          minHeight: compact ? 30 : 38,
          px: 1.5,
          borderRadius: 999,
          border: `2px solid ${INK}`,
          bgcolor: pillColor(theme, tone),
          color: tone === 'unavailable' ? '#7a6250' : INK,
          boxShadow:
            tone === 'unavailable' || tone === 'busy'
              ? 'none'
              : `0 3px 0 ${INK} !important`,
          fontSize: compact ? 13.5 : 16,
          fontWeight: 800,
          lineHeight: 1.2,
          textAlign: 'center',
          transition: 'background-color 240ms ease',
          '& .MuiSvgIcon-root': { fontSize: compact ? 18 : 21 },
        },
        [reducedMotion]: {
          '& .pp-cat': { animation: 'none', transition: 'none' },
        },
      })}
    >
      <svg className="pp-art" viewBox="58 160 1144 906" aria-hidden>
        <defs>
          <linearGradient id={`${id}fur`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc27d" />
            <stop offset="0.7" stopColor="#fca54b" />
          </linearGradient>
          <linearGradient id={`${id}cloud`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.25" className="pp-cloud-top" />
            <stop offset="1" className="pp-cloud-base" />
          </linearGradient>
        </defs>
        <g className="pp-cat">
          <path d={HEAD} className="pp-outline" />
          <path
            d={HEAD}
            className="pp-fur"
            fill={`url(#${id}fur)`}
            stroke="none"
          />
          {awake ? (
            <>
              <circle cx="316" cy="527" r="32" fill={INK} stroke="none" />
              <circle cx="595" cy="473" r="32" fill={INK} stroke="none" />
              <path
                d="M402 556C408 584 455 592 466 547C478 586 522 580 526 533"
                fill="none"
                strokeWidth="27"
              />
            </>
          ) : (
            <path
              d="M276 520C288 552 338 548 348 512M558 466C572 500 622 494 632 456"
              fill="none"
              strokeWidth="27"
            />
          )}
        </g>
        <path d={CLOUD} className="pp-outline" />
        <path d={CLOUD} fill={`url(#${id}cloud)`} stroke="none" />
      </svg>
      <span className="pp-pill">
        {spinning ? (
          <CircularProgress size={18} thickness={5} color="inherit" />
        ) : (
          <PowerSettingsNewRounded />
        )}
        <span>{label}</span>
      </span>
    </ButtonBase>
  )
}
