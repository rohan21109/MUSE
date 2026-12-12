import type { FC, ReactNode } from 'react';

import { cn } from '../../utils/cn';

export type ViewShellProps = {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  'data-testid'?: string;
  className?: string;
  scrollClassName?: string;
};

export const ViewShell: FC<ViewShellProps> = ({
  children,
  title,
  subtitle,
  headerRight,
  'data-testid': dataTestId,
  className,
  scrollClassName,
}) => (
  <div
    data-testid={dataTestId}
    className={cn(
      'surface-background relative flex h-full min-h-0 w-full flex-1 flex-col px-6 pt-6',
      className,
    )}
  >
    {(title || headerRight) && (
      <div className="mb-5 flex shrink-0 items-center justify-between gap-4">
        <div>
          {title && (
            <h1 className="font-heading text-3xl font-extrabold" data-testid="title">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="mt-1 text-base font-semibold opacity-75">{subtitle}</p>
          )}
        </div>
        {headerRight}
      </div>
    )}
    <div
      className={cn(
        'flex min-h-0 w-full flex-1 flex-col overflow-y-auto pb-6',
        scrollClassName,
      )}
    >
      {children}
    </div>
  </div>
);
