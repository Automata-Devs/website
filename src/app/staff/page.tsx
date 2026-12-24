import type { Metadata } from "next";
import { StaffStatus } from "./staff-status";

export const metadata: Metadata = {
  title: "Staff application",
  description: "Apply for the Automata Devs staff team with your Discord account, or see where your application stands.",
};

export default function Staff() {
  return <StaffStatus />;
}
