import { HugeiconsIcon } from '@hugeicons/react'
import { ICONS } from '../lib/icons.js'

/** Thin wrapper around Hugeicons. Usage: <AppIcon name="car" size={22} /> */
export default function AppIcon({ name, size = 24, strokeWidth = 1.8, color = 'currentColor', className }) {
  const icon = ICONS[name]
  if (!icon) return null
  return (
    <HugeiconsIcon icon={icon} size={size} strokeWidth={strokeWidth} color={color} className={className} />
  )
}
