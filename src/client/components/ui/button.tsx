import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Spinner } from "@/client/components/optic";

// The shared Button wears Optic's buttons (src/client/components/optic):
// default is the view's one primary, outline and secondary are secondary,
// ghost is quiet, destructive opens a destructive confirmation (red text) and
// link is an inline text link. Sizes: default 32px, sm and xs 28px, lg 40px.
const buttonVariants = cva("", {
  variants: {
    variant: {
      default: "o-btn o-btn-primary",
      outline: "o-btn o-btn-secondary",
      secondary: "o-btn o-btn-secondary",
      ghost: "o-btn o-btn-quiet",
      destructive: "o-btn o-btn-secondary o-btn-danger",
      link: "o-ws-link",
    },
    size: {
      default: "",
      xs: "o-sm",
      sm: "o-sm",
      lg: "o-lg",
      icon: "o-icon-btn",
      "icon-xs": "o-sm o-icon-btn",
      "icon-sm": "o-sm o-icon-btn",
      "icon-lg": "o-lg o-icon-btn",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

function Button({
  className,
  variant = "default",
  size = "default",
  pending = false,
  disabled,
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Disables the button and shows a spinner before the label while a mutation runs. */
    pending?: boolean;
  }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending ? <Spinner size="xs" /> : null}
      {children}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
