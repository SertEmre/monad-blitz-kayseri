import { Suspense } from "react";
import { Home } from "@/components/Home";

export default function Page() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[640px] skeleton" aria-label="Yükleniyor" />}>
      <Home />
    </Suspense>
  );
}
