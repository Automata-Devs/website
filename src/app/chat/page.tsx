import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatPage } from "./chat";

export const metadata: Metadata = {
  title: "Chat",
  description: "A private conversation on this website.",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ChatPage />
    </Suspense>
  );
}
