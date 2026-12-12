import { useRef, type FC } from 'react';

import { cn } from '../../utils/cn';

export type SliderProps = {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  className?: string;
  'aria-label'?: string;
  'data-testid'?: string;
};

export const Slider: FC<SliderProps> = ({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  className,
  'aria-label': ariaLabel,
  'data-testid': dataTestId,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const ratio = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) {
      return;
    }
    const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const raw = min + pct * (max - min);
    const stepped = Math.round(raw / step) * step;
    onChange(Number(Math.min(max, Math.max(min, stepped)).toFixed(4)));
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      data-testid={dataTestId}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        updateFromClientX(event.clientX);
      }}
      onPointerMove={(event) => {
        if (event.buttons === 1) {
          updateFromClientX(event.clientX);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
          event.preventDefault();
          onChange(Math.min(max, value + step));
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
          event.preventDefault();
          onChange(Math.max(min, value - step));
        }
      }}
      className={cn(
        'border-border surface-muted relative flex h-3.5 w-full cursor-pointer items-center rounded-full border-(length:--border-width)',
        className,
      )}
    >
      <div
        className="surface-primary h-full rounded-l-full"
        style={{ width: `${ratio * 100}%` }}
      />
      <div
        className="border-border absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-(length:--border-width) bg-white shadow-xs"
        style={{ left: `${ratio * 100}%` }}
      />
    </div>
  );
};
