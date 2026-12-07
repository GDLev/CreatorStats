// When proxy.ts answers a missing project with a 404, Next.js takes the page's title from this file, not the page.
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Project not found · CreatorStats" };

export default function ProjectNotFound() {
  return <p className="empty">No such project.</p>;
}
