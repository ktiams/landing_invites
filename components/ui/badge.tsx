import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-pill font-medium leading-none",
  {
    variants: {
      variant: {
        sage: "bg-sage-100 text-sage-700",
        gold: "bg-gold-100 text-gold-700",
        blush: "bg-blush text-[#8a5a5e]",
        lavender: "bg-lavender text-[#5b4b7a]",
        outline: "border border-line text-ink-soft",
        solid: "bg-sage-600 text-cream",
      },
      size: {
        sm: "px-2.5 py-1 text-2xs uppercase tracking-wider",
        md: "px-3 py-1.5 text-xs",
      },
    },
    defaultVariants: { variant: "sage", size: "sm" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}

export { Badge, badgeVariants };
