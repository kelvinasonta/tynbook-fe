import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { resolveAppHref, resolvePublicHref } from '@shared/utils/siteUrls';

interface CrossOriginLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  children: ReactNode;
}

/**
 * Links from the public marketing site into the authenticated workspace app
 * (`/auth`, `/dashboard`, `/onboarding`, `/billing`, `/org/...`).
 * Uses a native `<a href>` when crossing origins (`tynbook.com` -> `app.tynbook.com`)
 * and React Router `<Link>` in single-origin mode.
 */
export function AppLink({ to, children, ...rest }: CrossOriginLinkProps) {
  const { href, external } = resolveAppHref(to);
  if (external) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href} {...rest}>
      {children}
    </Link>
  );
}

/**
 * Links from the workspace/auth shell back to the public marketing site
 * (`/`, `/about`, `/pricing`, `/contact`, etc.).
 */
export function PublicSiteLink({ to, children, ...rest }: CrossOriginLinkProps) {
  const { href, external } = resolvePublicHref(to);
  if (external) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href} {...rest}>
      {children}
    </Link>
  );
}
