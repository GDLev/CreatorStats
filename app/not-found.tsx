import type { Metadata } from "next";
import NavLink from "@/components/NavLink";

export const metadata: Metadata = { title: "Not found · CreatorStats" };

export default function NotFound() {
  return (
    <>
      <h1>Not found</h1>
      <p><NavLink href="/">Back</NavLink></p>
    </>
  );
}
