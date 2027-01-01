import { cn } from './cn';
import EmptyState from './EmptyState';
import { TableSkeleton } from './Skeleton';

// The one table. Put Pagination in the footer prop so it sits inside the card.
//   <DataTable
//     columns={[{ key: 'name', header: 'Employee', render: (r) => r.name },
//               { key: 'days', header: 'Days', align: 'right' }]}
//     rows={rows} rowKey={(r) => r.id} loading={loading}
//     empty={<EmptyState title="No results" />}
//     footer={<Pagination ... />} />
// A column renders row[key] unless it has render(row). align: 'left' | 'right' | 'center'.
const ALIGN = { left: 'text-left', right: 'text-right tabular-nums', center: 'text-center' };

const DataTable = ({ columns, rows, rowKey = (r) => r.id, loading = false, empty, onRowClick, footer, minWidth = 640, className }) => {
  const isEmpty = !loading && (!rows || rows.length === 0);
  return (
    <div className={cn('overflow-hidden rounded-2xl border border-brand-200 bg-white shadow-sm', className)}>
      {loading ? (
        <TableSkeleton cols={Math.min(columns.length, 5)} />
      ) : isEmpty ? (
        empty || <EmptyState title="Nothing to show" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse" style={{ minWidth }}>
            <thead>
              <tr className="bg-brand-50">
                {columns.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    className={cn(
                      'whitespace-nowrap border-b border-brand-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500',
                      ALIGN[c.align || 'left'],
                      c.headerClassName
                    )}
                    style={c.width ? { width: c.width } : undefined}
                  >
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn('border-b border-brand-200/50 last:border-b-0 hover:bg-brand-50', onRowClick && 'cursor-pointer')}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={cn('px-4 py-3 align-middle text-sm text-gray-800', ALIGN[c.align || 'left'], c.className)}>
                      {c.render ? c.render(row) : row[c.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {footer}
    </div>
  );
};

export default DataTable;
