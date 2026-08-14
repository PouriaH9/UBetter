import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminProviders } from "@/components/admin/admin-providers";

export const metadata: Metadata = {
  title: "UBETTER Admin — Operations Console",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){try{var t=localStorage.getItem("ube_admin_theme");document.documentElement.setAttribute("data-admin-theme",t==="dark"?"dark":"light");}catch(e){document.documentElement.setAttribute("data-admin-theme","light");}})();`,
        }}
      />
      <AdminProviders>{children}</AdminProviders>
    </>
  );
}
