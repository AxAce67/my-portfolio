import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

// native <select> with the arrow set in from the edge, so every dropdown matches
export function Select({ className = '', wrapperClassName = '', ...props }: SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }) {
  return (
    <span className={`relative inline-block ${wrapperClassName}`}>
      <select {...props} className={`w-full appearance-none pr-9 ${className}`} />
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
    </span>
  );
}
