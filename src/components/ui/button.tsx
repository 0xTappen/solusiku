import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "neu-button inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-blue-600 text-white shadow hover:bg-blue-700 shadow-blue-500/20 hover:shadow-blue-500/30",
        secondary:
          "bg-emerald-600 text-white shadow hover:bg-emerald-700 shadow-emerald-500/20 hover:shadow-emerald-500/30",
        outline:
          "border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 shadow-sm",
        ghost:
          "hover:bg-slate-100 text-slate-700 hover:text-slate-900",
        danger:
          "bg-rose-600 text-white shadow hover:bg-rose-700 shadow-rose-500/20",
        accent:
          "bg-amber-500 text-slate-950 font-semibold shadow hover:bg-amber-600 shadow-amber-500/20",
        link: "text-blue-600 underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base font-semibold",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
