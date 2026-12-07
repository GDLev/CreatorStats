"use client";
// A link inside the site. Pages are fetched only when clicked (they look up live stats), and the current page
// dims while the next one loads.
import Link, { useLinkStatus } from "next/link";
import { useEffect, type ComponentProps } from "react";

export function usePendingClass(pending: boolean) {
  useEffect(() => {
    if (!pending) return;
    document.documentElement.classList.add("nav-pending");
    return () => document.documentElement.classList.remove("nav-pending");
  }, [pending]);
}

function Pending() {
  usePendingClass(useLinkStatus().pending);
  return null;
}

export default function NavLink({ children, ...props }: ComponentProps<typeof Link>) {
  return <Link prefetch={false} {...props}>{children}<Pending /></Link>;
}
