import { ListMusic } from 'lucide-react';
import type { FC } from 'react';

import { cn } from '../../utils/cn';

export const Mosaic: FC<{ images: string[]; className?: string; alt?: string }> = ({
  images,
  className,
  alt = 'Playlist cover',
}) => {
  const valid = images.filter(Boolean).slice(0, 4);

  if (valid.length === 0) {
    return (
      <div
        className={cn(
          'surface-card flex h-full w-full items-center justify-center',
          className,
        )}
      >
        <ListMusic className="size-12 opacity-25" />
      </div>
    );
  }

  if (valid.length < 4) {
    return (
      <img
        src={valid[0]}
        alt={alt}
        className={cn('h-full w-full object-cover', className)}
      />
    );
  }

  return (
    <div className={cn('grid h-full w-full grid-cols-2 grid-rows-2', className)}>
      {valid.map((src, idx) => (
        <img
          key={`${src}-${idx}`}
          src={src}
          alt=""
          className="h-full w-full object-cover"
        />
      ))}
    </div>
  );
};
