import { cn } from '@/lib/utils'

type LogoVariant = 'full' | 'icon'
type LogoSize = 'sm' | 'md' | 'lg'

interface LogoProps {
  variant?: LogoVariant
  size?: LogoSize
  className?: string
}

const sizeClasses: Record<LogoSize, { icon: string; text: string }> = {
  sm: { icon: 'size-6', text: 'text-base' },
  md: { icon: 'size-8', text: 'text-lg' },
  lg: { icon: 'size-10', text: 'text-xl' },
}

export function Logo({ variant = 'full', size = 'md', className }: LogoProps) {
  const sizes = sizeClasses[size]

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div
        className={cn(
          'flex items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold',
          sizes.icon
        )}
      >
        S
      </div>
      {variant === 'full' && (
        <span className={cn('font-semibold tracking-tight', sizes.text)}>
          SaaS App
        </span>
      )}
    </div>
  )
}
