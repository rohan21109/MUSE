import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentPropsWithoutRef, FC } from 'react';

import { cn } from '../../utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border-border border-(length:--border-width) px-2.5 py-0.5 text-xs font-bold leading-tight',
  {
    variants: {
      color: {
        primary: 'surface-primary',
        muted: 'surface-muted',
        purple: 'surface-accent-purple',
        green: 'surface-accent-green',
        yellow: 'surface-accent-yellow',
        blue: 'surface-accent-blue',
        orange: 'surface-accent-orange',
        cyan: 'surface-accent-cyan',
        red: 'surface-accent-red',
        dark: 'bg-foreground text-background',
      },
    },
    defaultVariants: {
      color: 'purple',
    },
  },
);

export type BadgeProps = ComponentPropsWithoutRef<'span'> &
  VariantProps<typeof badgeVariants>;

export const Badge: FC<BadgeProps> = ({ className, color, ...props }) => (
  <span className={cn(badgeVariants({ color }), className)} {...props} />
);
