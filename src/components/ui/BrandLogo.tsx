import React, { useState, useEffect } from 'react';
import { cn } from '../../utils/formatters';

export const CUSTOM_LOGO_KEY = 'mm_custom_app_logo';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-10 h-10',
  alt = 'MoneyMate Logo',
}) => {
  const [logoSrc, setLogoSrc] = useState<string>(() => {
    return localStorage.getItem(CUSTOM_LOGO_KEY) || './logo.png';
  });

  useEffect(() => {
    const handleLogoChange = () => {
      setLogoSrc(localStorage.getItem(CUSTOM_LOGO_KEY) || './logo.png');
    };
    window.addEventListener('mm-logo-updated', handleLogoChange);
    return () => window.removeEventListener('mm-logo-updated', handleLogoChange);
  }, []);

  return (
    <img
      src={logoSrc}
      alt={alt}
      className={cn('object-cover rounded-2xl select-none', className)}
      onError={() => {
        if (logoSrc !== './logo.png') {
          setLogoSrc('./logo.png');
        }
      }}
    />
  );
};
