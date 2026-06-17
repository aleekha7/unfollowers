import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Unfollowers — Instagram non-follower checker",
  description:
    "See who doesn't follow you back on Instagram. Runs entirely in your browser. Your data never leaves your device.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/*
          Apply the saved theme before React hydrates so there is no flash of
          the wrong color scheme. Falls back to the OS preference.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var stored = localStorage.getItem('unfollowers:theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (stored === 'dark' || (!stored && prefersDark)) {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
