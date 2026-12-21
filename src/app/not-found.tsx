import { Paper } from "@/components/paper";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="under-nav dots grid grow content-start justify-items-center bg-desk px-5 pt-[min(5vh,3rem)] pb-[min(34vh,22rem)]"><Paper scene="school" />
      <div className="w-full max-w-xl">
        <h1 className="text-center text-4xl font-extrabold sm:text-5xl">This page is wrong, but not on purpose</h1>
        <div className="sheet mt-7">
          <p className="text-lg font-bold">Find the mistake.</p>
          <div className="hand-neat pt-3 text-2xl">
            <p className="border-b-2 border-rule py-2">I clicked a link.</p>
            <p className="border-b-2 border-rule py-2"><span className="line-through decoration-pen decoration-[3px]">So there must be a page here.</span><span className="wipe block pt-1 font-bold text-pen" style={{ animationDelay: "0.5s" }}>It moved, or it belongs to another teacher.</span></p>
          </div>
          <p className="pt-6 text-right"><Link href="/" className="btn text-lg">Go home</Link></p>
        </div>
      </div>
    </main>
  );
}
