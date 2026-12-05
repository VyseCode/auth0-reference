import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Northstar Labs | Auth0 Developer Console",
    template: "%s | Northstar Labs",
  },
  description: "A local-only Auth0 developer tenant and identity dashboard reference.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
