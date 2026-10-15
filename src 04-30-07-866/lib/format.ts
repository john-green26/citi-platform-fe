export function money(value: number, signed = false): string {
  const abs = Math.abs(value).toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (!signed) return `£${abs}`
  if (value > 0) return `+£${abs}`
  if (value < 0) return `−£${abs}`
  return `£${abs}`
}

export function moneyWhole(value: number): string {
  return `£${Math.round(value).toLocaleString('en-GB')}`
}
