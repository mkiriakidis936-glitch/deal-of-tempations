import React from 'react';
import { cn } from '@/lib/utils';

// Χρώμα ανά variant (χρησιμοποιούν τα tarot tokens του tailwind.config.js).
// 23.3.0 · Upgrade 2.0 / 10.2: premium χρώματα (Champagne Gold, Deep Red, smaragdi, κρασί, μαύρο γυαλί)· κανένα μωβ/κυανό.
const VARIANTS = {
  red: 'cb-red',
  green: 'cb-green',
  dark: 'cb-glass',
  yellow: 'cb-gold',
  magenta: 'cb-wine',
  white: 'cb-ivory',
  cyan: 'cb-glass',
  purple: 'cb-wine',
};

const SIZES = {
  sm: 'text-xs px-3 py-2',
  md: 'text-sm px-4 py-2.5',
  lg: 'text-base px-6 py-3.5',
};

const ComicButton = React.forwardRef(function ComicButton(
  { children, variant = 'yellow', size = 'md', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'comic-boom font-heading inline-flex items-center justify-center gap-2 select-none',
        'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none',
        VARIANTS[variant] || VARIANTS.yellow,
        SIZES[size] || SIZES.md,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});

export default ComicButton;
