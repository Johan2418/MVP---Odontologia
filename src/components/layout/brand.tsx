import { cn } from "@/lib/utils";

export function ToothLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("h-6 w-6", className)}
    >
      <path d="M12 2.5c-1.7 0-2.6.9-4 .9S5.6 2.9 4.2 2.9C2.4 2.9 1 4.4 1.1 6.4c.1 1.8.9 3.5 1.5 5.3.7 2.1 1 6.2 1.7 8 .4 1.1 1 2.3 2.1 2.3 1.5 0 1.1-2.6 2.2-3.9.7-.8 1.4-.8 2.1 0 1.1 1.3.7 3.9 2.2 3.9 1.1 0 1.7-1.2 2.1-2.3.7-1.8 1-5.9 1.7-8 .6-1.8 1.4-3.5 1.5-5.3.1-2-1.3-3.5-3.1-3.5-1.4 0-2.2.9-3.9.9S13.7 2.5 12 2.5Z" />
    </svg>
  );
}
