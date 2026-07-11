import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill font-medium select-none transition-[transform,box-shadow,background-color,color] duration-200 ease-[var(--ease-out-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-55 active:translate-y-px [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "emboss bg-gradient-to-b from-gold-300 to-gold-500 text-[var(--color-accent-foreground)] hover:from-gold-200 hover:to-gold-400 active:emboss-pressed",
        secondary:
          "emboss bg-gradient-to-b from-sage-400 to-sage-600 text-cream hover:from-sage-300 hover:to-sage-500 active:emboss-pressed",
        cream:
          "emboss bg-gradient-to-b from-white to-sand text-ink hover:to-[var(--color-line)] active:emboss-pressed",
        outline:
          "border border-sage-300 bg-transparent text-ink-soft hover:bg-sage-50 hover:border-sage-400",
        ghost: "bg-transparent text-ink-soft hover:bg-sage-100/70",
        link: "text-gold-600 underline-offset-4 hover:underline hover:text-gold-700 rounded-none",
        danger:
          "emboss bg-gradient-to-b from-[#b06055] to-[#8f4034] text-cream hover:opacity-95 active:emboss-pressed",
      },
      size: {
        sm: "h-9 px-4 text-sm [&_svg]:size-4",
        md: "h-11 px-5 text-[0.95rem] [&_svg]:size-[1.05rem]",
        lg: "h-13 px-7 text-base [&_svg]:size-5",
        xl: "h-14 px-8 text-lg [&_svg]:size-5",
        icon: "size-11 [&_svg]:size-5",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  ),
);
Button.displayName = "Button";

export { Button, buttonVariants };
