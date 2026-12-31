"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LandingPage } from "../components/LandingPage";
import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const { ready, user } = useAuth();
  const router = useRouter();
  const [returning, setReturning] = useState(false);

  // Quem já entrou neste aparelho não vê a página piscar antes do painel.
  useEffect(() => {
    try {
      setReturning(localStorage.getItem("logado") === "1");
    } catch {
      /* sem armazenamento */
    }
  }, []);

  useEffect(() => {
    if (ready && user) router.replace("/app");
  }, [ready, user, router]);

  if (user || (returning && !ready)) {
    return <p className="p-10 text-center text-slate-400">Abrindo seu painel…</p>;
  }
  return <LandingPage />;
}
