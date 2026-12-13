import { ViewTransition, type ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import Background from "@/components/Background";
import "./styles/base.css";
import "./styles/stats.css";
import "./styles/home.css";
import "./styles/docs.css";
import "./styles/compare.css";
import "./styles/admin.css";
import "./styles/transitions.css";

export const metadata: Metadata = {
  title: "CreatorStats",
  icons: { icon: { url: "/icon.svg", type: "image/svg+xml" } },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#121115" };

// Every page sits in one column (.wrap). Naming it "content" makes React animate it on each navigation
// (see app/styles/transitions.css).
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Background />
        <ViewTransition name="content">
          <div className="wrap">
            {children}
            <footer>
              made with <span className="heart" aria-label="love">❤️</span> by{" "}
              <a href="https://gdlev.dev" target="_blank" rel="noopener">GDLev</a>
            </footer>
          </div>
        </ViewTransition>
      </body>
    </html>
  );
}
