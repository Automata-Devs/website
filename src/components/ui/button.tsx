import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 max-w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-center font-bold transition-[background-size,color,scale] duration-300 ease-glide active:scale-97 active:duration-100 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-foreground text-background hover:scale-103",
        // The fill comes up from the bottom edge.
        outline:
          "border-2 border-foreground bg-linear-to-t from-foreground to-foreground bg-size-[100%_0%] bg-bottom bg-no-repeat bg-origin-border hover:bg-size-[100%_100%] hover:text-background",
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
