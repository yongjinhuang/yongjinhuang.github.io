import { cn } from '@/lib/utils';

interface IconButtonProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  icon: React.ReactNode;
  href: string;
  className?: string;
  'aria-label': string;
}

export function IconButton({
  icon,
  href,
  className,
  ...props
}: IconButtonProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'w-11 h-11 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center transition-[transform,border-color,background-color,color] duration-200 active:scale-[0.985]',
        'bg-[var(--bg-card)] border border-[var(--card-border)] text-gray-600 dark:text-gray-300',
        '[@media(hover:hover)]:hover:border-accent/50 [@media(hover:hover)]:hover:text-accent-text',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        className
      )}
      {...props}
    >
      {icon}
    </a>
  );
}
