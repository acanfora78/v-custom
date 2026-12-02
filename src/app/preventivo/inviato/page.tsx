import type { Metadata } from "next";
import { Sent } from "@/components/quote/Sent";

export const metadata: Metadata = {
  title: "Richiesta inviata",
  robots: { index: false, follow: false },
};

export default function InviatoPage() {
  return <Sent />;
}
