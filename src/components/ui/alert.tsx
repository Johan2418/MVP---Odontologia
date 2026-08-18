import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type Kind = "error" | "success" | "info";

const styles: Record<Kind, string> = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-green-200 bg-green-50 text-green-800",
  info: "border-blue-200 bg-blue-50 text-blue-800",
};

const icons = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
};

export function Alert({
  kind = "info",
  title,
  children,
  className,
}: {
  kind?: Kind;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const Icon = icons[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={cn("flex gap-2.5 rounded-lg border px-4 py-3 text-sm", styles[kind], className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="[&>p]:mt-1">{children}</div>}
      </div>
    </div>
  );
}
