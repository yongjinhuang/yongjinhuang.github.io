import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'default' | 'accent';
  className?: string;
}

export function Card({
  children,
  variant = 'default',
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'glass-card rounded-xl p-6 md:p-8 group',
        variant === 'accent' && '!border-accent',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
