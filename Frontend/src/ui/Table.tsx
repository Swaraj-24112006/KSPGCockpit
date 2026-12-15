import type { HTMLAttributes, ReactNode, TableHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cx } from '../lib/cx';

export function Table({ className, children, ...rest }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-line bg-surface">
      <table className={cx('w-full border-collapse text-sm text-ink', className)} {...rest}>
        {children}
      </table>
    </div>
  );
}

export function Th({ numeric, className, children, ...rest }: ThHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <th
      className={cx(
        'sticky top-0 z-10 bg-sunken border-b border-line px-3 py-2 text-xs font-medium text-ink-muted whitespace-nowrap',
        numeric ? 'text-right' : 'text-left',
        className
      )}
      {...rest}
    >
      {children}
    </th>
  );
}

const ROW_STRIPES = { ok: 'border-l-4 border-l-ok', warn: 'border-l-4 border-l-warn', danger: 'border-l-4 border-l-danger' };

export function Tr({ status, className, children, ...rest }: HTMLAttributes<HTMLTableRowElement> & { status?: 'ok' | 'warn' | 'danger' }) {
  return (
    <tr className={cx('border-b border-line last:border-b-0 hover:bg-sunken/60 transition-colors', status && ROW_STRIPES[status], className)} {...rest}>
      {children}
    </tr>
  );
}

export function Td({ numeric, className, children, ...rest }: TdHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <td className={cx('px-3 py-1 h-[var(--row-h)] align-middle', numeric && 'text-right tabular-nums', className)} {...rest}>
      {children}
    </td>
  );
}

export function TableEmpty({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-6 text-center">{children}</td>
    </tr>
  );
}
