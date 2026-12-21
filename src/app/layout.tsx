import { NAME, SITE } from "@/lib/site";
import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Gabarito, Kalam, Patrick_Hand } from "next/font/google";
import { Motion } from "@/components/motion";
import { Nav } from "@/components/nav";
import { ClickSparks } from "@/components/click-sparks";
import { PagePencil } from "@/components/page-pencil";
import { EraserCrumbs } from "@/components/eraser-crumbs";
import { PencilCursor } from "@/components/pencil-cursor";
import { getTeacher } from "@/lib/auth";
import { unstable_rethrow } from "next/navigation";
import "./globals.css";

const body = Atkinson_Hyperlegible_Next({ variable: "--font-body", subsets: ["latin"] });
const title = Gabarito({ variable: "--font-title", subsets: ["latin"] });
const code = Atkinson_Hyperlegible_Mono({ variable: "--font-code", subsets: ["latin"] });
const quick = Kalam({ variable: "--font-quick", subsets: ["latin"], weight: "400" });
const neat = Patrick_Hand({ variable: "--font-neat", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: NAME, template: `%s · ${NAME}` },
  description: "Practice spotting student misconceptions and giving better feedback, before you're in front of a class.",
};
export const viewport: Viewport = { themeColor: "#ffd23f" };

/** If the database is down, pages still get a navbar and their own error message. */
async function whoIsHere() {
  try {
    return await getTeacher();
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const teacher = await whoIsHere();
  return (
    <html lang="en" className={`${body.variable} ${title.variable} ${code.variable} ${quick.variable} ${neat.variable} antialiased`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col font-sans">
        {/* Before anything shows, so the handwriting and pen color don't flash first for teachers who changed them. */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.print)document.documentElement.dataset.print="";if(localStorage.pen)document.documentElement.dataset.pen=localStorage.pen}catch{}` }} />
        <PencilCursor />
        <ClickSparks />
        <PagePencil />
        <EraserCrumbs />
        <Motion>
          {/* Here and not in each page, so it stays put while pages change under it. */}
          <Nav teacher={teacher && { name: teacher.name, isGuest: teacher.isGuest, isAdmin: teacher.isAdmin }} />
          {children}
        </Motion>
      </body>
    </html>
  );
}
