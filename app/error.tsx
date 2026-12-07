"use client";
import NavLink from "@/components/NavLink";

export default function Error({ error }: { error: Error }) {
  return (
    <>
      <h1>Something went wrong</h1>
      <p className="sub">{error.message}</p>
      <p><NavLink href="/">Back</NavLink></p>
    </>
  );
}
