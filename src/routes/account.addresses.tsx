import { createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

export const Route = createFileRoute("/account/addresses")({
  component: AddressesPage,
});

function AddressesPage() {
  return (
    <div>
      <h2 className="text-lg font-semibold">Addresses</h2>
      <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16 text-center">
        <MapPin className="h-10 w-10 text-muted-foreground" />
        <p className="mt-3 text-sm text-muted-foreground">No saved addresses yet.</p>
      </div>
    </div>
  );
}
