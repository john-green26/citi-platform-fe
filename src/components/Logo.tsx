import arc from '@/assets/citi-arc.svg'

export function Logo({ tone = 'ink' }: { tone?: 'ink' | 'white' | 'blue' }) {
  return (
    <span className="relative inline-block h-[45px] w-[67px] shrink-0">
      <span
        className={`font-display text-[40px] leading-[44px] font-semibold tracking-[-2px] ${tone === 'white' ? 'text-white' : tone === 'blue' ? 'text-[#2458dc]' : 'text-[#1b2846]'}`}
      >
        citi
      </span>
      <img src={arc} alt="" width={33} height={14} className="pointer-events-none absolute top-[-1px] left-5" />
    </span>
  )
}
