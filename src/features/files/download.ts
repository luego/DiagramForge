export const formats = ['JSON', 'SVG', 'PNG'] as const
export type Format = typeof formats[number]

export function filename(name: string, format: Format): string {
  const base = name.replace(/[<>:"/\\|?*\p{Cc}]+/gu, '-').trim().replace(/[. ]+$/, '') || 'Diagram'
  const safe = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(base) ? '_' + base : base
  return `${Array.from(safe).slice(0, 100).join('')}.${format.toLowerCase()}`
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
