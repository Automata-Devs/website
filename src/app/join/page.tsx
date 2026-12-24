import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { StaffPage } from "@/components/staff-page";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Join us",
  description: "Discord staff wanted. Help run a game and software dev community. Volunteer role, unpaid.",
};

export default function Join() {
  return (
    <StaffPage
      title={["Discord", "staff", "wanted"]}
      icon="welcome"
      text={
        <div>
          <p>Help run a game and software dev community.</p>
          <p className="font-extrabold">Volunteer role, unpaid.</p>
        </div>
      }
      actions={
        <>
          <Link href="/staff" className={buttonVariants({ size: "lg" })}><Icon name="apply" />Apply now</Link>
          <Link href="/roles" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="roles" />See the roles</Link>
        </>
      }
    />
  );
}
