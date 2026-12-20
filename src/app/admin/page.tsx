import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { AdminAccounts } from "@/components/admin-accounts";
import { Stat } from "@/components/report-bits";
import { allAccounts } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function Admin() {
  await requireAdmin();
  const { accounts, guests } = await allAccounts();
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const active = accounts.filter((a) => a.lastActive && a.lastActive > weekAgo).length;
  return (
    <>
      <main className="flex grow flex-col">
        <div className="under-nav dots bg-desk"><Paper />
          <div className="wrap py-10 sm:py-14">
            <h1 className="text-4xl font-bold sm:text-5xl">All accounts</h1>
            <dl className="tiles max-w-3xl">
              <Stat label="Accounts" value={String(accounts.length)} />
              <Stat label="Active this week" value={String(active)} />
              <Stat label="Students helped" value={String(accounts.reduce((n, a) => n + a.students, 0))} />
              <Stat label="Guests" value={String(guests)} />
            </dl>
          </div>
        </div>
        <div className="dots grow bg-mark"><Paper scene="school" /><div className="wrap py-10"><AdminAccounts accounts={accounts} /></div></div>
      </main>
    </>
  );
}
