import type { FC, ReactNode } from 'react';

import { cn } from '../../utils/cn';

export type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  'data-testid'?: string;
};

export const EmptyState: FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
  'data-testid': dataTestId,
}) => (
  <div
    data-testid={dataTestId ?? 'empty-state'}
    className={cn(
      'flex flex-col items-center justify-center gap-3 p-8 text-center',
      className,
    )}
  >
    {icon && (
      <div className="surface-primary border-border shadow-shadow flex size-16 items-center justify-center rounded-xl border-(length:--border-width)">
        {icon}
      </div>
    )}
    <h3 className="font-heading text-xl font-extrabold">{title}</h3>
    {description && (
      <p className="max-w-md text-sm opacity-75">{description}</p>
    )}
    {action && <div className="mt-2">{action}</div>}
  </div>
);
