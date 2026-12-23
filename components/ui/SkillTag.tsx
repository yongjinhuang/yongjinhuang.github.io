import { cn } from '@/lib/utils';

interface SkillTagProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function SkillTag({ children, icon, className }: SkillTagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-gray-200/90 dark:border-white/10 bg-gray-50 dark:bg-white/[0.04]',
        'font-mono text-xs font-medium text-gray-700 dark:text-gray-200',
        className
      )}
    >
      {icon && (
        <span className="text-gray-500 dark:text-gray-400 shrink-0">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}
