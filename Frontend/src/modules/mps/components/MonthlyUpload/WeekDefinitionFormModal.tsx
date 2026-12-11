import React from 'react';
import { Button, Dialog, Field, Input } from '../../../../ui';
import { WeekDefinition } from '../../types';

interface WeekDefinitionFormModalProps {
  isOpen: boolean;
  editingWeek: WeekDefinition | null;
  formMonth: string;
  setFormMonth: (m: string) => void;
  formWeekNo: number;
  setFormWeekNo: (n: number) => void;
  formStartDate: string;
  setFormStartDate: (d: string) => void;
  formEndDate: string;
  setFormEndDate: (d: string) => void;
  formHolidayDays: number;
  setFormHolidayDays: (d: number) => void;
  formLabel: string;
  setFormLabel: (l: string) => void;
  calculateDays: (s: string, e: string) => number;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const WeekDefinitionFormModal: React.FC<WeekDefinitionFormModalProps> = ({
  isOpen,
  editingWeek,
  formMonth,
  setFormMonth,
  formWeekNo,
  setFormWeekNo,
  formStartDate,
  setFormStartDate,
  formEndDate,
  setFormEndDate,
  formHolidayDays,
  setFormHolidayDays,
  formLabel,
  setFormLabel,
  calculateDays,
  onClose,
  onSubmit
}) => {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={editingWeek ? 'Edit week definition' : 'Add custom week definition'}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="week-def-form" variant="primary">
            {editingWeek ? 'Save changes' : 'Add week bucket'}
          </Button>
        </>
      }
    >
      <form id="week-def-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Planning month" required>
            <Input
              type="month"
              required
              value={formMonth}
              onChange={(e) => setFormMonth(e.target.value)}
            />
          </Field>
          <Field label="Week number" required>
            <Input
              type="number"
              min="1"
              max="53"
              required
              value={formWeekNo}
              onChange={(e) => setFormWeekNo(parseInt(e.target.value) || 1)}
              className="tabular-nums"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Start date" required>
            <Input
              type="date"
              required
              value={formStartDate}
              onChange={(e) => setFormStartDate(e.target.value)}
            />
          </Field>
          <Field label="End date" required>
            <Input
              type="date"
              required
              value={formEndDate}
              onChange={(e) => setFormEndDate(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Holiday / off days" required>
          <Input
            type="number"
            min="0"
            required
            value={formHolidayDays}
            onChange={(e) => setFormHolidayDays(parseInt(e.target.value) || 0)}
            className="tabular-nums"
          />
        </Field>

        <Field label="Week label (optional)">
          <Input
            type="text"
            value={formLabel}
            onChange={(e) => setFormLabel(e.target.value)}
            placeholder="e.g. Week 1 (01-09 Aug)"
          />
        </Field>

        {formStartDate && formEndDate && (
          <div className="bg-sunken/60 p-3 rounded-md border border-line text-xs text-ink-muted flex items-center justify-between">
            <span>Calculated duration:</span>
            <span className="font-semibold text-ink tabular-nums">
              {calculateDays(formStartDate, formEndDate)} total days
            </span>
          </div>
        )}
      </form>
    </Dialog>
  );
};
