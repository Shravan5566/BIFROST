import React from 'react';

interface BifrostLogoProps {
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BifrostLogo: React.FC<BifrostLogoProps> = ({
  showWordmark = true,
  size = 'md',
  className = '',
}) => {
  const heightClass = !showWordmark
    ? 'h-5'
    : size === 'sm'
    ? 'h-6'
    : size === 'lg'
    ? 'h-10'
    : 'h-8';

  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <img
        src="/bifrost-logo.png"
        alt="BIFROST"
        className={`${heightClass} w-auto object-contain`}
      />
    </div>
  );
};
