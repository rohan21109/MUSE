import { useState, type FC, type ReactNode } from 'react';

import { cn } from '../../utils/cn';

export type TooltipProps = {
  content?: ReactNode;
  children: ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  disabled?: boolean;
  wrapperClassName?: string;
};

export const Tooltip: FC<TooltipProps> = ({
  content,
  children,
  side = 'top',
  disabled = false,
  wrapperClassName,
}) => {
  const [open, setOpen] = useState(false);

  if (disabled || !content) {
    return <>{children}</>;
  }

  const positionClasses = {
    top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
    bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
    left: 'right-full top-1/2 mr-2 -translate-y-1/2',
    right: 'left-full top-1/2 ml-2 -translate-y-1/2',
  }[side];

  return (
    <div
      className={cn('relative inline-flex', wrapperClassName)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
      {open && (
        <div
          role="tooltip"
          className={cn(
            'surface-popover border-border shadow-shadow pointer-events-none absolute z-50 rounded-md border-(length:--border-width) px-2.5 py-1 text-xs font-medium whitespace-nowrap',
            positionClasses,
          )}
        >
          {content}
        </div>
      )}
    </div>
  );
};
