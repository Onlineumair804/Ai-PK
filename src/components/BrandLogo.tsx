import React from 'react';

export const APP_LOGO_SRC =
  '/assets/aistudio/file_0000000022149211a21bd0c21af5652b_03ffdafc.png';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-20 h-20',
  xl: 'w-32 sm:w-36 h-auto',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', className = '' }) => {
  if (size === 'xl') {
    return (
      <img
        src={APP_LOGO_SRC}
        alt="AI PK EARN Logo"
        className={`${SIZE_CLASSES.xl} object-contain drop-shadow-[0_6px_18px_rgba(212,175,55,0.35)] mx-auto select-none ${className}`}
      />
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-xl bg-[#071A33] ring-2 ring-[#D4AF37]/60 shadow-lg overflow-hidden flex items-center justify-center flex-shrink-0 p-0.5 ${className}`}
    >
      <img
        src={APP_LOGO_SRC}
        alt="AI PK EARN Logo"
        className="w-full h-full object-contain select-none"
      />
    </div>
  );
};
