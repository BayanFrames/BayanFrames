import React from 'react';

interface AnimatedBurgerIconProps {
  open: boolean;
  className?: string;
}

export const AnimatedBurgerIcon: React.FC<AnimatedBurgerIconProps> = ({
  open,
  className = '',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={`w-4 h-4 shrink-0 ${className}`}
  >
    <line
      x1="4"
      y1="6"
      x2="20"
      y2="6"
      className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [transform-box:view-box] [transform-origin:12px_6px] ${
        open ? '[transform:translateY(6px)_rotate(45deg)]' : ''
      }`}
    />
    <line
      x1="4"
      y1="12"
      x2="20"
      y2="12"
      className={`transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] [transform-box:view-box] [transform-origin:12px_12px] ${
        open ? 'opacity-0 [transform:scaleX(0)]' : 'opacity-100'
      }`}
    />
    <line
      x1="4"
      y1="18"
      x2="20"
      y2="18"
      className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [transform-box:view-box] [transform-origin:12px_18px] ${
        open ? '[transform:translateY(-6px)_rotate(-45deg)]' : ''
      }`}
    />
  </svg>
);
