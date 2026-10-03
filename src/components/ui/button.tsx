import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2458dc]/40 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-[#2458dc] text-white hover:bg-[#1c49b8] active:bg-[#173d9c]',
        outline: 'border border-[#e3e8f0] bg-white text-[#1b2846] hover:bg-[#f5f7fb]',
        ghost: 'bg-transparent text-[#2458dc] hover:bg-[#edf3ff]',
        navy: 'bg-[#101b3e] text-white hover:bg-[#18264f]',
      },
      size: {
        default: 'h-11 px-4',
        sm: 'h-8 px-3 text-sm',
        lg: 'h-11 w-full',
        icon: 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
