import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 max-w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-center font-bold transition-[background-size,color,scale] duration-300 ease-glide active:scale-97 active:duration-100 disabled:pointer-events-none disabled:cursor-not-allowed disabled:text-muted-foreground",
  {
    variants: {
      variant: {
        default: "bg-foreground text-background hover:scale-103 disabled:bg-card",
        // The fill comes up from the bottom edge.
        outline:
          "border-2 border-foreground bg-linear-to-t from-foreground to-foreground bg-size-[100%_0%] bg-bottom bg-no-repeat bg-origin-border hover:bg-size-[100%_100%] hover:text-background disabled:border-border disabled:bg-none",
      },
      size: {
        default: "px-4 py-2 text-base",
        lg: "min-h-14 px-7 py-3",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

/** A choice among buttons. A circle grows from the centre of the chosen one (--fill in globals.css). Other buttons fill from the bottom on hover. */
const choiceVariants = cva(
  "choice inline-flex min-h-11 max-w-full shrink-0 items-center justify-center rounded-full border-2 px-4 text-center text-base font-bold",
  {
    variants: { selected: { true: "", false: "" }, off: { true: "cursor-not-allowed border-border text-muted-foreground", false: "cursor-pointer border-foreground" } },
    compoundVariants: [
      { selected: true, off: false, className: "text-background [--fill:101%]" },
      { selected: false, off: false, className: "hover:bg-card" },
      // Still shows which one was chosen
      { selected: true, off: true, className: "bg-card" },
    ],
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
