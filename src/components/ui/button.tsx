import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva("key", {
  variants: {
    variant: {
      /** The one thing to do on a page. */
      main: "[--key:var(--signal)] [--key-edge:var(--signal-deep)]",
      default: "",
      outline: "[--key:var(--paper)] [--key-edge:var(--ink)] [--key-text:var(--ink)]",
    },
    size: { default: "", lg: "" },
  },
  defaultVariants: { variant: "default", size: "default" },
});

const Button = ({ className, variant, size, ...props }: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) => (
  <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />
);

export { Button, buttonVariants };
