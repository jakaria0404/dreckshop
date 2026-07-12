import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";

export const Route = createFileRoute("/dreck-admin/products/$id/edit")({ component: Page });

function Page() {
  const { id } = Route.useParams();
  return (
    <div>
      <PageHeader title="Edit product" description="Update product information." />
      <ProductForm productId={id} />
    </div>
  );
}
