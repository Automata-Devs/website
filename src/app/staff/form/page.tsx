import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationForm } from "./application-form";

export const metadata: Metadata = { title: "Your application", robots: { index: false } };
export default function Form() {
  return (
    <Suspense fallback={<div aria-busy className="page sections" />}>
      <ApplicationForm />
    </Suspense>
  );
}
