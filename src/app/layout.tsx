import type { Metadata } from "next";
import "@fontsource-variable/nunito/index.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/caveat/index.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "curatedheart Â· Matchmaker studio",
  description: "Thoughtfully matched, sweetly connected.",
  icons: { icon: "/heart.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
