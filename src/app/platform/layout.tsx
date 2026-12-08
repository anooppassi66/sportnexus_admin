"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

// Super admin console. Uses its own token (platform_token) so it never mixes with a tenant admin session.
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (pathname === "/platform/login") { setReady(true); return; }
    if (!localStorage.getItem("platform_token")) { router.replace("/platform/login"); return; }
    setReady(true);
  }, [pathname, router]);

  function logout() {
    localStorage.removeItem("platform_token");
    router.push("/platform/login");
  }

  if (!ready) return null;
  if (pathname === "/platform/login") return <>{children}</>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#1e1e21] px-6 py-4 flex items-center justify-between">
        <div>
          <div className="text-[#f69a39] font-bold text-xl tracking-wide">PAPAS</div>
          <div className="text-white/40 text-[10px] uppercase tracking-widest mt-0.5">Platform Console</div>
        </div>
        <button onClick={logout} className="text-white/40 text-[12px] hover:text-white/70 transition-colors">⎋ Logout</button>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}
