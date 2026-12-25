import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const StaffWanted = () => (
  <section className="page flex flex-wrap items-center justify-between gap-x-12 gap-y-6 pb-(--section)">
    <div>
      <h2 className="text-section">Discord staff wanted</h2>
      <p className="prose mt-2">Help run a game and software dev community. Volunteer role, unpaid.</p>
    </div>
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
      <Link href="/staff" className={buttonVariants()}>Apply for staff</Link>
      <Link href="/roles" className="text-link">See the roles</Link>
    </div>
  </section>
);
