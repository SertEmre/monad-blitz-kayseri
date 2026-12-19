import { Suspense } from "react";
import { LoanView } from "@/components/LoanView";

async function Loan({ params }: PageProps<"/kredi/[id]">) {
  const { id } = await params;
  const n = Number(id);
  return Number.isInteger(n) && n >= 0 ? <LoanView id={n} /> : <p>Geçersiz kredi numarası.</p>;
}

export default function Page(props: PageProps<"/kredi/[id]">) {
  return (
    <Suspense fallback={<div className="h-24 animate-pulse rounded-2xl bg-stone-100" />}>
      <Loan {...props} />
    </Suspense>
  );
}
