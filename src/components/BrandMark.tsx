import React from 'react';

interface BrandMarkProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = 'dark',
  size = 'md',
  showText = true,
  subtitle = 'Restaurant OS',
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-lg rounded-lg',
    md: 'w-10 h-10 text-2xl rounded-xl',
    lg: 'w-12 h-12 text-3xl rounded-2xl',
  }[size];

  const boxStyle =
    variant === 'dark'
      ? 'bg-[#D6883B] text-[#26190B]'
      : 'bg-[#9E5316] text-white';

  const titleColor = variant === 'dark' ? 'text-white' : 'text-[#26190B]';
  const subColor = variant === 'dark' ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${sizeClasses} ${boxStyle} flex items-center justify-center font-serif font-bold shadow-sm shrink-0 leading-none`}
      >
        S
      </div>
      {showText && (
        <div className="min-w-0">
          <div className={`font-semibold tracking-tight leading-tight text-base ${titleColor}`}>
            Suvaicious <span className="font-normal opacity-80">POS</span>
          </div>
          {subtitle && (
            <div className={`text-[11px] font-medium tracking-wide uppercase ${subColor}`}>
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
