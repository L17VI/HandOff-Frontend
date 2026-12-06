import type { ReactNode } from 'react'

export function AdminTable({
  label,
  headings,
  children,
}: {
  label: string
  headings: string[]
  children: ReactNode
}) {
  return (
    <div className="admin-table-frame">
      <table
        role="table"
        className="admin-table"
        aria-label={label}
      >
        <thead role="rowgroup">
          <tr role="row">
            {headings.map((heading) => (
              <th
                key={heading}
                scope="col"
              >
                {heading}
              </th>
            ))}
            <th scope="col">
              <span className="sr-only">Действия</span>
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">{children}</tbody>
      </table>
    </div>
  )
}
