import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'white' | 'secondary' | 'danger' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ComponentType<{ className?: string }>;
  iconPosition?: 'left' | 'right';
  children?: React.ReactNode;
  className?: string;
}

/**
 * Standardized reusable Button component.
 * Primary style is based on the 'Record Rent' white action button on the Dashboard.
 * Ensures consistent h-10 height, font weight, rounded corners, and exact gap-2 spacing between icon and text.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconPosition = 'left',
  children,
  className = '',
  disabled,
  type = 'button',
  ...props
}, ref) => {
  const baseStyles = 'box-border inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-150 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed shrink-0';

  const sizeStyles = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-11 px-5 text-sm sm:text-base',
  }[size];

  const variantStyles = {
    // Primary white background button matching 'Record Rent' on Dashboard
    primary: 'bg-white hover:bg-zinc-100 text-slate-950 shadow-sm border border-slate-200/80 dark:border-transparent',
    white: 'bg-white hover:bg-zinc-100 text-slate-950 shadow-sm border border-slate-200/80 dark:border-transparent',
    secondary: 'bg-slate-100 hover:bg-slate-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800',
    danger: 'bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60',
    outline: 'bg-transparent border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300',
    ghost: 'bg-transparent text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900',
  }[variant];

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`${baseStyles} ${sizeStyles} ${variantStyles} ${className}`.trim()}
      {...props}
    >
      {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 stroke-[2.5] shrink-0" />}
      {children && <span>{children}</span>}
      {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 stroke-[2.5] shrink-0" />}
    </button>
  );
});

Button.displayName = 'Button';

export const PrimaryButton = React.forwardRef<HTMLButtonElement, ButtonProps>((props, ref) => (
  <Button ref={ref} variant="primary" {...props} />
));

PrimaryButton.displayName = 'PrimaryButton';
