import type { ReactNode } from 'react'

export const LEGAL_LINK_CLASS =
  'font-medium text-ink underline decoration-gold-dark/60 underline-offset-4 hover:decoration-gold-dark'

interface LegalSectionProps {
  title: string
  children: ReactNode
}

export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  )
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5 marker:text-gold-dark">{children}</ul>
}

interface LegalTableProps {
  headers: readonly string[]
  rows: readonly (readonly ReactNode[])[]
}

export function LegalTable({ headers, rows }: LegalTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gold-dark/20">
      <table className="w-full min-w-[36rem] border-collapse text-left text-xs sm:text-sm">
        <thead className="bg-card/80 text-ink">
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col" className="px-3 py-2 font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-gold-dark/15 align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-3 py-2 text-ink-soft">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
