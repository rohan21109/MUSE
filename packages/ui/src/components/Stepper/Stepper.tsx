import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import type { FC } from 'react';

import { cn } from '../../utils/cn';
import { Button } from '../Button/Button';

export type StepperProps = {
  valueLabel: string;
  onDecrement: () => void;
  onIncrement: () => void;
  className?: string;
};

export const Stepper: FC<StepperProps> = ({
  valueLabel,
  onDecrement,
  onIncrement,
  className,
}) => (
  <div
    className={cn(
      'surface-muted border-border inline-flex h-8 items-center rounded-md border-(length:--border-width)',
      className,
    )}
  >
    <button
      type="button"
      onClick={onDecrement}
      className="hover:bg-primary/40 flex h-full cursor-pointer items-center justify-center px-2"
    >
      <Minus className="size-3.5" />
    </button>
    <span className="border-border border-x-(length:--border-width) px-2.5 font-mono text-xs tabular-nums">
      {valueLabel}
    </span>
    <button
      type="button"
      onClick={onIncrement}
      className="hover:bg-primary/40 flex h-full cursor-pointer items-center justify-center px-2"
    >
      <Plus className="size-3.5" />
    </button>
  </div>
);

export type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

export const Pagination: FC<PaginationProps> = ({
  page,
  totalPages,
  onPageChange,
}) => {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex items-center justify-center gap-2 py-3">
      <Button
        size="icon-sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft className="size-4" />
      </Button>
      <span className="font-mono text-xs font-bold">
        Page {page} / {totalPages}
      </span>
      <Button
        size="icon-sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
};
