import React from 'react';
import { cn } from '../../utils/formatters';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'flat' | 'gradient' | 'mint' | 'elevated';
  hoverEffect?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  variant = 'default',
  hoverEffect = false,
  ...props
}) => {
  const variants = {
    default: 'bg-white border border-brand-border/70 shadow-soft',
    flat: 'bg-white border border-brand-border/50',
    mint: 'bg-brand-mint/60 border border-brand-mintDark/60',
    gradient: 'bg-gradient-to-br from-brand-primary to-[#094734] text-white shadow-premium',
    elevated: 'bg-white border border-brand-border/60 shadow-card',
  };

  return (
    <div
      className={cn(
        'rounded-2xl md:rounded-3xl p-5 md:p-6 transition-all duration-200',
        variants[variant],
        hoverEffect && 'hover:shadow-card-hover hover:-translate-y-0.5 cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
