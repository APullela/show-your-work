import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Gabarito, Kalam, Patrick_Hand } from "next/font/google";
import { Motion } from "@/components/motion";
import { PencilCursor } from "@/components/pencil-cursor";
import "./globals.css";

const body = Atkinson_Hyperlegible_Next({ variable: "--font-body", subsets: ["latin"] });
const title = Gabarito({ variable: "--font-title", subsets: ["latin"] });
const code = Atkinson_Hyperlegible_Mono({ variable: "--font-code", subsets: ["latin"] });
const quick = Kalam({ variable: "--font-quick", subsets: ["latin"], weight: "400" });
const neat = Patrick_Hand({ variable: "--font-neat", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  metadataBase: new URL("https://wrong-on-purpose.vercel.app"),
  title: { default: "Wrong on Purpose", template: "%s · Wrong on Purpose" },
  description: "Practice spotting student misconceptions and giving better feedback, before you're in front of a class.",
};
export const viewport: Viewport = { themeColor: "#ffd23f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${title.variable} ${code.variable} ${quick.variable} ${neat.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col font-sans">
        <PencilCursor />
        <Motion>{children}</Motion>
      </body>
    </html>
  );
}
