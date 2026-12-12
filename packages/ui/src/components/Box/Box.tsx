import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentPropsWithoutRef, FC } from 'react';

import { cn } from '../../utils/cn';

const boxVariants = cva(
  'rounded-md border-border border-(length:--border-width)',
  {
    variants: {
      variant: {
        default: 'surface-muted',
        background: 'surface-background',
        primary: 'surface-primary',
        card: 'surface-card',
        popover: 'surface-popover',
        accentPurple: 'surface-accent-purple',
        accentGreen: 'surface-accent-green',
        accentYellow: 'surface-accent-yellow',
        accentBlue: 'surface-accent-blue',
        accentCyan: 'surface-accent-cyan',
      },
      shadow: {
        default: 'shadow-shadow',
        nav: 'shadow-nav',
        none: 'shadow-none',
      },
    },
    defaultVariants: {
      variant: 'default',
      shadow: 'default',
    },
  },
);

export type BoxProps = ComponentPropsWithoutRef<'div'> &
  VariantProps<typeof boxVariants>;

export const Box: FC<BoxProps> = ({ className, variant, shadow, ...props }) => (
  <div className={cn(boxVariants({ variant, shadow }), className)} {...props} />
);
