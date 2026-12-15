import React, { useState, useCallback } from 'react';
import { Badge, Banner, Card, Field, Input, Textarea } from '../../ui';
import SpecLimitTrendGraph from './SpecLimitTrendGraph';

interface SpecLimitInputPanelProps {
  usl: number;
  lsl: number;
  measurements: number[];
  onUslChange: (val: number) => void;
  onLslChange: (val: number) => void;
  onMeasurementsChange: (vals: number[]) => void;
  title: string;
}

/**
 * SpecLimitInputPanel — Inputs for USL, LSL, and measurement values
 * with inline validation and a live-updating SpecLimitTrendGraph.
 */
export default function SpecLimitInputPanel({
  usl,
  lsl,
  measurements,
  onUslChange,
  onLslChange,
  onMeasurementsChange,
  title,
}: SpecLimitInputPanelProps) {
  const [measurementText, setMeasurementText] = useState<string>(
    measurements.join(', ')
  );
  const [parseError, setParseError] = useState<string>('');

  const validationError =
    !isNaN(usl) && !isNaN(lsl) && usl <= lsl
      ? 'USL must be greater than LSL — adjust either limit so USL > LSL.'
      : '';

  const handleMeasurementTextChange = useCallback(
    (raw: string) => {
      setMeasurementText(raw);

      if (raw.trim() === '') {
        onMeasurementsChange([]);
        setParseError('');
        return;
      }

      const tokens = raw
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      const parsed: number[] = [];
      const bad: string[] = [];

      for (const tok of tokens) {
        const n = Number(tok);
        if (isNaN(n)) {
          bad.push(tok);
        } else {
          parsed.push(n);
        }
      }

      if (bad.length > 0) {
        setParseError(`Non-numeric values ignored: ${bad.join(', ')}`);
      } else {
        setParseError('');
      }

      onMeasurementsChange(parsed);
    },
    [onMeasurementsChange]
  );

  return (
    <Card className="space-y-3 bg-sunken/30">
      <div className="flex items-center justify-between border-b border-line pb-2">
        <span className="text-xs font-semibold text-ink">{title}</span>
        <Badge tone="neutral">Spec limit analysis</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="USL (Upper spec limit)">
          <Input
            type="number"
            step="0.01"
            value={usl}
            onChange={(e) => onUslChange(parseFloat(e.target.value) || 0)}
          />
        </Field>
        <Field label="LSL (Lower spec limit)">
          <Input
            type="number"
            step="0.01"
            value={lsl}
            onChange={(e) => onLslChange(parseFloat(e.target.value) || 0)}
          />
        </Field>
      </div>

      {validationError && (
        <Banner tone="danger">{validationError}</Banner>
      )}

      {!validationError && !isNaN(usl) && !isNaN(lsl) && (
        <Banner tone="ok">
          Center line (CL) = ({usl} + {lsl}) / 2 = {((usl + lsl) / 2).toFixed(2)}
        </Banner>
      )}

      <Field
        label="Measurement values (comma-separated)"
        hint={`${measurements.length} measurement${measurements.length !== 1 ? 's' : ''} entered`}
        error={parseError || undefined}
      >
        <Textarea
          value={measurementText}
          onChange={(e) => handleMeasurementTextChange(e.target.value)}
          rows={2}
          placeholder="e.g. 6.19, 6.39, 8.24, 6.22, 6.19"
        />
      </Field>

      {!validationError && measurements.length > 0 && (
        <div className="pt-2 border-t border-line">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-ink">
              Specification-limit trend graph
            </span>
            <Badge tone="ok">Live preview</Badge>
          </div>
          <SpecLimitTrendGraph
            usl={usl}
            lsl={lsl}
            measurements={measurements}
            height={260}
          />
        </div>
      )}
    </Card>
  );
}
