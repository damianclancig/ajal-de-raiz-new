import AdminNav from "@/components/admin/admin-nav";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (!session.user.isAdmin) {
    redirect('/');
  }

  return (
    <div>
      <AdminNav />
      <main className="py-8 px-4 md:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
