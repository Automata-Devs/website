import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 max-w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-center font-bold transition-[background-size,background-color,border-color,box-shadow,color,scale] duration-300 ease-glide active:scale-97 active:duration-100 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        // The one blue action of a screen. Its light grows a little under the pointer.
        default: "bg-accent text-accent-foreground shadow-[0_0_0_0_var(--accent-soft)] hover:shadow-[0_0_0_6px_var(--accent-soft)] hover:bg-[#33bcff]",
        // Quieter: a hairline pill whose fill comes up from the bottom edge.
        outline:
          "border border-[color-mix(in_srgb,var(--foreground)_22%,transparent)] bg-linear-to-t from-foreground to-foreground bg-size-[100%_0%] bg-bottom bg-no-repeat bg-origin-border hover:border-foreground hover:bg-size-[100%_100%] hover:text-background",
      },
      size: {
        default: "px-4 py-2 text-base",
        lg: "min-h-14 px-7 py-3",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
