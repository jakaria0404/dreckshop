import { Link } from "@tanstack/react-router";
import logoAsset from "@/assets/dreckshop-logo-v2.png.asset.json";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2 ${className}`}>
      <img
        src={logoAsset.url}
        alt="Dreck Shop"
        className="h-9 w-9 object-contain sm:h-10 sm:w-10"
      />
      <span className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
        Dreck Shop
      </span>
    </Link>
  );
}
