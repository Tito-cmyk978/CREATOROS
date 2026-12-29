import React from 'react';

export type DinoMarkVariant = 'brand' | 'mono' | 'white' | 'watermark';

// Twitter-inspired minimal geometric dinosaur silhouette ("Creator-saurus").
// Single clean path: crisp at 16px, zero fine teeth, zero gradients.
export const CREATOR_SAURUS_PATH =
  'M17.6 4.2c2.8-.2 6.8.7 9.4 2 .5.3.8.8.7 1.4l-.2 1.1c-.1.5-.5.8-1 .9l-4.5.7 3.2 1.4c.5.2.7.8.4 1.3-.3.5-.9.9-1.6.9l-4.5-.1c-.3 1.4-.2 2.7.2 3.8l1.6.7c.4.2.5.7.2 1.1-.3.3-.8.4-1.2.2l-1.5-.6c-.4 1.7-.9 3.6-1.2 5.2l.4 2.4c.1.7-.4 1.3-1.1 1.3h-4c-.6 0-1-.5-1-1.1l.1-2.8c-2.6-.1-6.5-1.1-9.3-3.1-.6-.4-.4-1.3.3-1.4 3.4-.3 6.3-1.2 8.2-3.5 1.8-2.2 2.2-5 2.4-8.1.1-1.8 1.3-3.1 3-3.2Z';

const VARIANT_CLASSES: Record<DinoMarkVariant, string> = {
  brand: 'text-[#EA580C] dark:text-[#F97316]',
  mono: 'text-slate-900 dark:text-slate-100',
  white: 'text-white',
  watermark: 'text-slate-300/60 dark:text-slate-700/50',
};

export const CreatorSaurusMark: React.FC<{
  size?: number;
  variant?: DinoMarkVariant;
  className?: string;
  decorative?: boolean;
}> = ({ size = 24, variant = 'brand', className = '', decorative = false }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${VARIANT_CLASSES[variant]} ${className}`}
    role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : 'Creator-saurus logo'}
    aria-hidden={decorative ? true : undefined}
  >
    <path d={CREATOR_SAURUS_PATH} />
  </svg>
);

export const CreatorSaurusLockup: React.FC<{
  size?: 'sm' | 'md';
  variant?: 'brand' | 'mono';
  className?: string;
}> = ({ size = 'md', variant = 'brand', className = '' }) => {
  const iconSize = size === 'sm' ? 20 : 24;
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${className}`}>
      <CreatorSaurusMark size={iconSize} variant={variant} decorative />
      <span
        className={`font-display font-bold tracking-[-0.025em] ${
          size === 'sm' ? 'text-[14px]' : 'text-[15px]'
        } text-slate-900 dark:text-slate-50`}
      >
        CREATOROS
      </span>
    </span>
  );
};
