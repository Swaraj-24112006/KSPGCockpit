import React from 'react';
import { buildMonthOptions } from '../utils/dateContext';
import { Button, Select } from '../../../ui';
import { cx } from '../../../lib/cx';

interface MonthSelectProps {
  value: string;
  onChange: (month: string) => void;
  className?: string;
  id?: string;
}

export const MonthSelect: React.FC<MonthSelectProps> = ({
  value,
  onChange,
  className,
  id
}) => {
  const options = buildMonthOptions();
  const years = Array.from(new Set(options.map((o) => o.year))).sort((a, b) => a - b);
  const isValueCovered = options.some((o) => o.value === value);

  return (
    <Select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cx(
        'w-auto text-xs font-medium',
        className
      )}
    >
      {!isValueCovered && value && (
        <option value={value}>{value}</option>
      )}
      {years.map((y) => (
        <optgroup key={y} label={String(y)}>
          {options
            .filter((o) => o.year === y)
            .map((o) => (
              <option key={o.value} value={o.value}>
                {o.label} {o.isCurrent ? '• Current' : ''}
              </option>
            ))}
        </optgroup>
      ))}
    </Select>
  );
};

interface TodayButtonProps {
  onClick: () => void;
  className?: string;
}

export const TodayButton: React.FC<TodayButtonProps> = ({
  onClick,
  className
}) => {
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={onClick}
      className={className}
      title="Jump to today"
    >
      Today
    </Button>
  );
};
