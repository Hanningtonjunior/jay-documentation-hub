import { notFound } from "next/navigation";
import { AdminResourceClient } from "@/components/admin/admin-resource-client";
import { Badge } from "@/components/ui/badge";
import { adminResources } from "@/lib/admin-resources";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ resource: string }>;
};

export default async function AdminResourcePage({ params }: Props) {
  await requireAdmin();
  const { resource } = await params;
  const config = adminResources[resource];
  if (!config) notFound();

  return (
    <section className="bg-muted px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Badge>Admin CRUD</Badge>
        <h1 className="mt-4 text-3xl font-bold text-accent">{config.title}</h1>
        <p className="mt-2 text-slate-600">{config.description}</p>
        <div className="mt-8">
          <AdminResourceClient resourceKey={resource} config={config} />
        </div>
      </div>
    </section>
  );
}
