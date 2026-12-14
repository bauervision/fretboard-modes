// src/utils/ui.ts

export function clampMod(n: number, mod: number): number {
  if (!Number.isFinite(n) || !Number.isFinite(mod) || mod <= 0) return 0
  return ((n % mod) + mod) % mod
}

export function panelClass(dark: boolean): string {
  return [
    'w-full',
    'rounded-2xl',
    dark
      ? 'fm-glass-panel backdrop-blur-md'
      : 'border border-[color:var(--border)] bg-[color:var(--bg-panel)]',
  ].join(' ')
}

export function chipClass(dark: boolean): string {
  return [
    'inline-flex items-center gap-2',
    'rounded-xl',
    'border',
    dark
      ? 'border-white/10 bg-white/[0.04] text-white'
      : 'border-[color:var(--border)] bg-[color:var(--brand-surface)] text-[color:var(--brand-secondary)]',
    'px-2.5 py-1.5',
  ].join(' ')
}

export function btnClass(dark: boolean): string {
  return [
    'px-3 py-1.5',
    'rounded-xl',
    'border',
    'text-sm font-medium',
    'transition-all duration-150',
    dark
      ? 'border-white/12 bg-white/[0.06] hover:bg-white/[0.12] hover:border-white/22 text-white/90 active:scale-[0.98]'
      : 'border-[color:var(--border)] bg-[color:var(--bg-panel)] hover:bg-[color:var(--brand-surface)] text-[color:var(--text)]',
    'disabled:opacity-40 disabled:pointer-events-none',
  ].join(' ')
}

export function btnPrimaryClass(): string {
  return [
    'px-3.5 py-1.5',
    'rounded-xl',
    'border border-[#3ce2e8]/30',
    'text-sm font-semibold text-[#041418]',
    'bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8]',
    'hover:from-[#3be1e7] hover:to-[#1fb3b8]',
    'shadow-[0_0_20px_rgba(31,164,169,0.28)]',
    'transition-all duration-150 active:scale-[0.98]',
  ].join(' ')
}

export const miniInputClass = [
  'w-16 rounded-lg',
  'border border-white/15',
  'px-2.5 py-1',
  'text-sm font-mono text-white',
  'bg-[#070d16]',
  'focus:outline-none focus:ring-2 focus:ring-[color:var(--accent-root)]/50 focus:border-[color:var(--accent-root)]',
].join(' ')
