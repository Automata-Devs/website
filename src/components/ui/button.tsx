import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 max-w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full text-center font-semibold transition-[background-size,color,scale] duration-500 ease-glide hover:scale-103 active:scale-97 active:duration-150 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-foreground text-background",
        // The fill comes up from the bottom edge.
        outline:
          "border-2 border-foreground bg-linear-to-t from-foreground to-foreground bg-size-[100%_0%] bg-bottom bg-no-repeat bg-origin-border hover:bg-size-[100%_100%] hover:text-background",
      },
      size: {
        default: "px-5 py-2 text-base",
        lg: "px-8 py-4 text-lg md:text-xl",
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
