import type { ReactNode } from "react";

export interface DemoLinkProps {
  to: string;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
}
export type DemoLinkComponent = (props: DemoLinkProps) => ReactNode;

/** Default: a plain anchor. Route files pass a wrapper around TanStack Router's <Link> for client-side navigation. */
export const PlainLink: DemoLinkComponent = ({ to, children, ...rest }) => (
  <a href={to} {...rest}>
    {children}
  </a>
);
