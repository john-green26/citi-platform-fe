import { createContext, useContext } from 'react'
import type { WealthValue } from '@/wealth'

export const WealthContext = createContext<WealthValue | null>(null)

export function useWealth() {
  const value = useContext(WealthContext)
  if (!value) throw new Error('useWealth must be used within WealthProvider')
  return value
}
