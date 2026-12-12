import type { FC } from 'react';

import { cn } from '../../utils/cn';

export const Skeleton: FC<{ className?: string }> = ({ className }) => (
  <div
    className={cn(
      'border-border/30 bg-foreground/10 animate-pulse rounded-md border',
      className,
    )}
  />
);
