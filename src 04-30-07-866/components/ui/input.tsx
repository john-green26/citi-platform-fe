import { type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Field({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cn('flex flex-col gap-2 text-sm font-medium text-[#1b2846]', className)}>
      {label}
      {children}
    </label>
  )
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-12 w-full rounded-lg border border-[#e3e8f0] bg-white px-3 text-sm font-normal text-[#1b2846] outline-none focus:border-[#2458dc]',
        className,
      )}
      {...props}
    />
  )
}
