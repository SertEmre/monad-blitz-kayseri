import { Suspense } from "react";
import { LoanView } from "@/components/LoanView";

async function Loan({ params }: PageProps<"/kredi/[id]">) {
  const { id } = await params;
  const n = Number(id);
  return Number.isInteger(n) && n >= 0 ? <LoanView id={n} /> : <p className="note note-warn mx-auto max-w-[640px]">Geçersiz kredi numarası.</p>;
}

export default function Page(props: PageProps<"/kredi/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton mx-auto h-64 max-w-[640px]" aria-label="Yükleniyor" />}>
      <Loan {...props} />
    </Suspense>
  );
}
