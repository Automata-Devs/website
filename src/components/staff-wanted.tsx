import Link from "next/link";
import { Ending } from "@/components/ending";
import { buttonVariants } from "@/components/ui/button";

export const StaffWanted = () => (
  <Ending>
    <div>
      <h2 className="text-name">Discord staff wanted</h2>
      <p className="mt-4 text-item">Help run a game and software dev community. Volunteer role, unpaid.</p>
    </div>
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
      <Link href="/staff" className={buttonVariants({ size: "lg" })}>Apply for staff</Link>
      <Link href="/roles" className="text-link">See the roles</Link>
    </div>
  </Ending>
);
