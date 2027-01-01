import { Suspense } from "react";
import { wajibAdmin } from "@/lib/auth";
import { Chatbot } from "../chatbot";

export default function HalamanAsisten() {
  return <Suspense fallback={<p>Memuat…</p>}><Isi /></Suspense>;
}

async function Isi() {
  await wajibAdmin();
  return (
    <>
      <h1 className="text-2xl font-bold">Asisten BI</h1>
      <p className="text-sm">Menjawab dari seluruh data simulasi.</p>
      <Chatbot filter={{}} />
    </>
  );
}
