import { useState } from 'react';
import type { ShowImage } from '../api/types';

// TVMaze's portrait format. Exported because the skeletons must hold this exact
// ratio, or the real poster replacing one reflows the page.
export const POSTER_ASPECT_RATIO = 'aspect-[210/295]';

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

export interface ShowPosterProps {
  image: ShowImage | null;
  name: string;
  size?: keyof ShowImage;
  className?: string;
}

// A missing poster and one that fails to load resolve to the same placeholder.
export function ShowPoster({ image, name, size = 'medium', className = '' }: ShowPosterProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const requested = image ? image[size] : null;
  const source = requested !== failedUrl ? requested : null;

  if (!source) {
    return (
      <div
        role="img"
        aria-label={`No poster for ${name}`}
        className={`${POSTER_ASPECT_RATIO} ${className} flex items-center justify-center rounded-md bg-slate-200 text-lg font-semibold text-slate-500 select-none`}
      >
        {initialsOf(name)}
      </div>
    );
  }

  return (
    // TODO: srcset - narrow viewports download the wide poster
    <img
      src={source}
      alt={`Poster for ${name}`}
      loading="lazy"
      width={210}
      height={295}
      onError={() => setFailedUrl(source)}
      className={`${POSTER_ASPECT_RATIO} ${className} rounded-md bg-slate-100 object-cover`}
    />
  );
}
