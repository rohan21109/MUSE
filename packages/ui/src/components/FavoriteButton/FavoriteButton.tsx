import { Heart } from 'lucide-react';
import type { FC } from 'react';

import { cn } from '../../utils/cn';
import { Button } from '../Button/Button';
import { Tooltip } from '../Tooltip/Tooltip';

export const FavoriteButton: FC<{
  isFavorite: boolean;
  onToggle: () => void;
  variant?: 'icon' | 'boxed';
  size?: 'sm' | 'default';
  label?: string;
  className?: string;
  'data-testid'?: string;
}> = ({
  isFavorite,
  onToggle,
  variant = 'icon',
  size = 'default',
  label,
  className,
  'data-testid': dataTestId,
}) => (
  <Tooltip content={label ?? (isFavorite ? 'Remove from favorites' : 'Add to favorites')}>
    <Button
      size={size === 'sm' ? 'icon-sm' : 'icon'}
      variant={variant === 'boxed' ? 'secondary' : 'text'}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      data-testid={dataTestId ?? 'favorite-button'}
      className={className}
    >
      <Heart
        className={cn(
          'size-4 transition-transform',
          isFavorite && 'fill-accent-red text-accent-red scale-110',
        )}
      />
    </Button>
  </Tooltip>
);
