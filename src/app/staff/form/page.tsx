import type { Metadata } from "next";
import { ApplicationForm } from "./application-form";

export const metadata: Metadata = { title: "Your application", robots: { index: false } };

export default function Form() {
  return <ApplicationForm />;
}
