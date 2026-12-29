import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { Ring } from "@/components/loading";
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

/**
 * A button that can show that it is working. While `loading` is true the words stay in place, so the button
 * keeps its width, and a ring takes their place. It cannot be clicked again until it is done.
 */
function Button({
  className,
  variant,
  size,
  loading,
  disabled,
  children,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants> & { loading?: boolean }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-loading={loading ? "" : undefined}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        buttonVariants({ variant, size }),
        "relative",
        loading && (variant === "outline" ? "disabled:border-foreground disabled:text-foreground" : "disabled:bg-foreground disabled:text-background"),
        className,
      )}
      {...props}
    >
      <span className={cn("inline-flex min-w-0 items-center justify-center gap-2", loading && "opacity-0")}>{children}</span>
      {loading && (
        <span aria-hidden className="absolute inset-0 grid place-items-center">
          <Ring className="size-5" />
        </span>
      )}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants, choiceVariants };
