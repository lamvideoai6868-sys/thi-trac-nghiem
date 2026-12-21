import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const styles = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 border-brand-600",
  secondary: "bg-white text-stone-800 hover:bg-stone-100 border-stone-300",
  danger: "bg-white text-brand-700 hover:bg-brand-50 border-brand-600",
};
export const buttonClass = (variant: keyof typeof styles = "primary") =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]}`;

export function Button({ variant, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof styles }) {
  return <button type="button" className={`${buttonClass(variant)} ${className}`} {...props} />;
}

export function LinkButton({ href, variant, children }: { href: string; variant?: keyof typeof styles; children: ReactNode }) {
  return <Link href={href} className={buttonClass(variant)}>{children}</Link>;
}
