
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChessMate — Meet. Connect. Play.",
  description:
    "Meet chess players around the world through random video chat and play chess together.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
