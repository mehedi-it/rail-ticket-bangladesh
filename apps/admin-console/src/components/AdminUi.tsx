import React, { useState, useMemo } from 'react';

export interface DataTableColumn<T> {
  key: string;
  labelBn: string;
  labelEn: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  csvValue?: (row: T) => string | number;
}

interface DataTableProps<T> {
  lang: 'bn' | 'en';
  rows: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T, idx: number) => string;
  searchPlaceholderBn?: string;
  searchPlaceholderEn?: string;
  searchableText: (row: T) => string;
  filterLabelBn?: string;
  filterLabelEn?: string;
  filterOptions?: Array<{ value: string; label: string }>;
  filterMatch?: (row: T, filterValue: string) => boolean;
  loading?: boolean;
  error?: string;
  emptyBn?: string;
  emptyEn?: string;
  exportFilename?: string;
  pageSize?: number;
}

export function exportRowsToCsv<T>(filename: string, columns: DataTableColumn<T>[], rows: T[]) {
  const header = columns.map((c) => `"${c.labelEn.replace(/"/g, '""')}"`).join(',');
  const lines = rows.map((row) =>
    columns
      .map((c) => {
        const val = c.csvValue ? c.csvValue(row) : '';
        return `"${String(val ?? '').replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  const csv = [header, ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DataTable<T>({
  lang,
  rows,
  columns,
  rowKey,
  searchPlaceholderBn = 'খুঁজুন...',
  searchPlaceholderEn = 'Search...',
  searchableText,
  filterLabelBn = 'ফিল্টার',
  filterLabelEn = 'Filter',
  filterOptions,
  filterMatch,
  loading = false,
  error = '',
  emptyBn = 'কোনো তথ্য পাওয়া যায়নি।',
  emptyEn = 'No records found.',
  exportFilename,
  pageSize = 10,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [filterVal, setFilterVal] = useState('ALL');
  const [sortKey, setSortKey] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (q && !searchableText(row).toLowerCase().includes(q)) return false;
      if (filterVal !== 'ALL' && filterMatch && !filterMatch(row, filterVal)) return false;
      return true;
    });
  }, [rows, search, filterVal, searchableText, filterMatch]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return filtered;
    const getter = col.sortValue;
    return [...filtered].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={lang === 'bn' ? searchPlaceholderBn : searchPlaceholderEn}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm flex-1 min-w-[160px] max-w-xs"
          />
          {filterOptions && filterOptions.length > 0 && (
            <select
              aria-label={lang === 'bn' ? filterLabelBn : filterLabelEn}
              value={filterVal}
              onChange={(e) => {
                setFilterVal(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
            >
              <option value="ALL">{lang === 'bn' ? 'সকল' : 'All'}</option>
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>

        {exportFilename && sorted.length > 0 && (
          <button
            type="button"
            onClick={() => exportRowsToCsv(exportFilename, columns, sorted)}
            className="px-3 py-1.5 rounded-lg border border-[#006A4E]/40 text-[#006A4E] text-xs font-bold hover:bg-[#ECFDF5]"
          >
            {lang === 'bn' ? 'CSV এক্সপোর্ট' : 'Export CSV'} ({sorted.length})
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-8 text-center text-sm text-gray-500">
          {lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...'}
        </div>
      ) : paged.length === 0 ? (
        <div className="py-8 text-center text-sm text-gray-500 border border-dashed border-gray-200 rounded-xl">
          {lang === 'bn' ? emptyBn : emptyEn}
        </div>
      ) : (
        <div className="overflow-x-auto border border-gray-200 rounded-xl bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#006A4E] text-white font-bold">
                {columns.map((col) => (
                  <th key={col.key} className="py-2.5 px-3 whitespace-nowrap">
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        <span>{lang === 'bn' ? col.labelBn : col.labelEn}</span>
                        {sortKey === col.key && <span>{sortDir === 'asc' ? '↑' : '↓'}</span>}
                      </button>
                    ) : (
                      <span>{lang === 'bn' ? col.labelBn : col.labelEn}</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {paged.map((row, idx) => (
                <tr key={rowKey(row, idx)} className="hover:bg-slate-50">
                  {columns.map((col) => (
                    <td key={col.key} className="py-2.5 px-3">
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600 pt-1">
          <span>
            {lang === 'bn'
              ? `পৃষ্ঠা ${safePage} / ${totalPages} (মোট ${sorted.length})`
              : `Page ${safePage} of ${totalPages} (${sorted.length} total)`}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 border rounded disabled:opacity-40"
            >
              {lang === 'bn' ? 'পূর্ববর্তী' : 'Prev'}
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 border rounded disabled:opacity-40"
            >
              {lang === 'bn' ? 'পরবর্তী' : 'Next'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel, cancelLabel, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200">
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        <p className="text-sm text-gray-600">{message}</p>
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2 border border-gray-300 rounded-lg font-bold text-sm text-gray-700 hover:bg-gray-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-sm"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
