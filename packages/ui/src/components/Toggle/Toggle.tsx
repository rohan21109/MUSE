import type { FC, ReactNode } from 'react';

import { cn } from '../../utils/cn';

export type ToggleProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  'data-testid'?: string;
  className?: string;
  thumbContent?: ReactNode;
};

export const Toggle: FC<ToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  'data-testid': dataTestId,
  className,
  thumbContent,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    data-testid={dataTestId}
    onClick={() => onChange(!checked)}
    className={cn(
      'border-border relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-(length:--border-width) p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50',
      checked ? 'surface-primary' : 'surface-muted',
      className,
    )}
  >
    <span
      className={cn(
        'border-border flex size-4 items-center justify-center rounded-full border-(length:--border-width) bg-white text-black transition-transform',
        checked ? 'translate-x-5' : 'translate-x-0',
      )}
    >
      {thumbContent}
    </span>
  </button>
);
