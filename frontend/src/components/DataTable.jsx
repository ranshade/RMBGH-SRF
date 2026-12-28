import React from "react";

/** shadcn-style table. columns: [{ key, label, className, cell(row) }] */
export function DataTable({ columns, rows, rowKey = (r) => r.id, empty = "No results.", minWidth = 720, onRowClick }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <thead><tr className="border-b border-slate-200">{columns.map((c) => <th key={c.key} className={`h-10 px-4 font-medium text-slate-500 ${c.className || ""}`}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 ? <tr><td colSpan={columns.length} className="h-24 text-center text-slate-500">{empty}</td></tr>
            : rows.map((r) => <tr key={rowKey(r)} onClick={onRowClick && (() => onRowClick(r))} style={onRowClick && { cursor: "pointer" }} className="border-b border-slate-200 transition-colors last:border-0 hover:bg-slate-50">{columns.map((c) => <td key={c.key} className={`px-4 py-3 ${c.className || ""}`}>{c.cell(r)}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}
