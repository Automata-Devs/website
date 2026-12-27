import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 max-w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-center font-bold transition-[background-size,color,scale] duration-300 ease-glide active:scale-97 active:duration-100 disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-border disabled:bg-none disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none disabled:hover:scale-100",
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

/** A choice among buttons. The chosen one fills out from the centre. Other buttons still fill from the bottom on hover. */
const choiceVariants = cva(
  "inline-flex min-h-11 max-w-full shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-foreground bg-[radial-gradient(circle_at_center,var(--foreground)_0_68%,transparent_70%)] bg-center bg-no-repeat px-4 text-center text-base font-bold transition-[background-size,color] duration-300 ease-glide",
  {
    variants: {
      selected: {
        true: "bg-size-[160%_160%] text-background",
        false: "bg-size-[0%_0%] hover:bg-card",
      },
      off: {
        true: "cursor-not-allowed border-border bg-size-[0%_0%] text-muted-foreground hover:bg-transparent",
        false: "",
      },
    },
    defaultVariants: { selected: false, off: false },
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

export { Button, buttonVariants, choiceVariants };
