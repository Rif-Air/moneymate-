import React from 'react';
import { cn } from '../../utils/formatters';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'positive' | 'negative' | 'warning' | 'info' | 'mint' | 'neutral';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  className,
  variant = 'neutral',
  size = 'md',
  ...props
}) => {
  const variants = {
    positive: 'bg-financial-positiveBg text-financial-positive border border-emerald-200/50',
    negative: 'bg-financial-negativeBg text-financial-negative border border-red-200/50',
    warning: 'bg-financial-warningBg text-financial-warning border border-amber-200/50',
    info: 'bg-financial-infoBg text-financial-info border border-blue-200/50',
    mint: 'bg-brand-mint text-brand-primary border border-brand-mintDark/70',
    neutral: 'bg-gray-100 text-gray-700 border border-gray-200/60',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 font-medium rounded-full',
    md: 'text-xs px-2.5 py-1 font-semibold rounded-full',
  };

  return (
    <span
      className={cn('inline-flex items-center gap-1 leading-none select-none', variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </span>
  );
};
