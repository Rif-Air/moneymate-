import React from 'react';
import { cn } from '../../utils/formatters';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-10 h-10',
  alt = 'MoneyMate Logo',
}) => {
  return (
    <img
      src="./logo.png?v=2"
      alt={alt}
      className={cn('object-cover rounded-2xl select-none', className)}
    />
  );
};
