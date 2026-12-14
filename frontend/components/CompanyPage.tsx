"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ReactNode, Suspense, useEffect, useState } from "react";
import { CompanyDto, listCompanies } from "@/lib/api";

function Inner({ title, children }: { title: string; children: (c: CompanyDto) => ReactNode }) {
  const wanted = useSearchParams().get("companyId");
  const [company, setCompany] = useState<CompanyDto | null>(null);
  const [message, setMessage] = useState("Loading...");

  useEffect(() => {
    listCompanies()
      .then((list) => {
        setCompany(list.find((c) => c.id === wanted) ?? list[0] ?? null);
        setMessage("Set up your company first.");
      })
      .catch((e) => setMessage(e instanceof Error ? e.message : "Could not load"));
  }, [wanted]);

  return (
    <div className="studio-shell">
      <div className="studio-topbar">
        <div className="studio-topbar-l">
          <Link href="/" className="studio-back">← Back to Orbit</Link>
          <h1 className="studio-title">{title}</h1>
        </div>
      </div>
      {company ? children(company) : <div className="studio-card"><p className="fhint">{message}</p></div>}
    </div>
  );
}

export default function CompanyPage(props: { title: string; children: (c: CompanyDto) => ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Inner {...props} />
    </Suspense>
  );
}
