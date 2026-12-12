import type { ComponentProps, FC } from 'react';

import { cn } from '../../utils/cn';

export const PlayerShell: FC<ComponentProps<'div'>> = ({
  children,
  className,
  ...props
}) => (
  <div
    className={cn(
      'grid h-screen w-screen grid-rows-[auto_1fr_auto] overflow-hidden',
      className,
    )}
    {...props}
  >
    {children}
  </div>
);
