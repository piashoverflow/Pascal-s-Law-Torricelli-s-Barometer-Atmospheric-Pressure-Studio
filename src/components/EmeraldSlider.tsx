import React from 'react';

interface EmeraldSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  displayValue?: string;
  minLabel?: string;
  maxLabel?: string;
  onChange: (value: number) => void;
}

export const EmeraldSlider: React.FC<EmeraldSliderProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  displayValue,
  minLabel,
  maxLabel,
  onChange,
}) => {
  const clamped = Math.max(min, Math.min(max, value));
  const pct = ((clamped - min) / (max - min)) * 100;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-slate-900 leading-snug">
          {label}
        </label>
        <div className="font-mono-num text-sm font-bold text-emerald-700 shrink-0">
          {displayValue ?? clamped}
          <span className="ml-1 text-xs font-medium text-slate-600">{unit}</span>
        </div>
      </div>

      <div className="relative flex items-center py-1">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={clamped}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="emerald-slider"
          style={{
            background: `linear-gradient(to right, #059669 0%, #059669 ${pct}%, #d1fae5 ${pct}%, #d1fae5 100%)`,
          }}
        />
      </div>

      {(minLabel || maxLabel) && (
        <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-500">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </div>
  );
};
