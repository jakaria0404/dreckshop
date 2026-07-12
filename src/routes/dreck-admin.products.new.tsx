import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";

export const Route = createFileRoute("/dreck-admin/products/new")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="Add new product" description="Fill the details and save." />
      <ProductForm />
    </div>
  );
}
