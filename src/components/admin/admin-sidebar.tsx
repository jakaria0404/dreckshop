import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  ShieldCheck,
  Ticket,
  Image as ImageIcon,
  FolderTree,
  Wallet,
  Star,
  Bell,
  CreditCard,
  Plug,
  BarChart3,
  Megaphone,
  Settings,
  Lock,
  Store,
  LogOut,
  Shield,
  FileText,
  HelpCircle,
  Sparkles,
  Download,

} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Item = { title: string; to: string; icon: any; external?: boolean; ownerOnly?: boolean };

const groups: { label: string; items: Item[] }[] = [
  {
    label: "Overview",
    items: [
      { title: "Dashboard", to: "/dreck-admin", icon: LayoutDashboard },
      { title: "My Store", to: "/", icon: Store, external: true },
    ],
  },
  {
    label: "Sales",
    items: [
      { title: "Orders", to: "/dreck-admin/orders", icon: ShoppingCart },
      { title: "Coupons", to: "/dreck-admin/coupons", icon: Ticket },
      { title: "Wallet", to: "/dreck-admin/wallet", icon: Wallet },
      { title: "Reports", to: "/dreck-admin/reports", icon: BarChart3 },
    ],
  },
  {
    label: "Catalog",
    items: [
      { title: "Products", to: "/dreck-admin/products", icon: Package },
      { title: "Import G2Bulk", to: "/dreck-admin/import-g2bulk", icon: Download },
      { title: "Categories", to: "/dreck-admin/categories", icon: FolderTree },
      { title: "Reviews", to: "/dreck-admin/reviews", icon: Star },
    ],
  },

  {
    label: "Customers",
    items: [
      { title: "Users", to: "/dreck-admin/users", icon: Users },
      { title: "Admin Management", to: "/dreck-admin/admins", icon: ShieldCheck, ownerOnly: true },
    ],
  },
  {
    label: "Marketing",
    items: [
      { title: "Special Product", to: "/dreck-admin/special-product", icon: Sparkles },
      { title: "Banners", to: "/dreck-admin/banners", icon: ImageIcon },
      { title: "Marketing", to: "/dreck-admin/marketing", icon: Megaphone },
      { title: "Notifications", to: "/dreck-admin/notifications", icon: Bell },
    ],
  },
  {
    label: "Content",
    items: [
      { title: "Site Pages", to: "/dreck-admin/pages", icon: FileText },
      { title: "FAQ Manager", to: "/dreck-admin/faqs", icon: HelpCircle },
    ],
  },
  {
    label: "System",
    items: [
      { title: "Payment Settings", to: "/dreck-admin/payment-settings", icon: CreditCard },
      { title: "API Integrations", to: "/dreck-admin/integrations", icon: Plug },
      { title: "Website Settings", to: "/dreck-admin/settings", icon: Settings },
      { title: "Security & Logs", to: "/dreck-admin/security", icon: Lock },
    ],
  },
];

export function AdminSidebar({ email, isOwner }: { email?: string | null; isOwner: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (to: string) => (to === "/dreck-admin" ? pathname === to : pathname.startsWith(to));

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/dreck-admin";
  }

  return (
    <Sidebar collapsible="icon" className="border-r border-white/10">
      <SidebarHeader className="border-b border-white/10 px-3 py-4">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-yellow-400/10">
            <Shield className="h-5 w-5 text-yellow-400" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">Dreck Admin</div>
            <div className="truncate text-[11px] text-slate-400">Control Panel</div>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((item) => {
                  if (item.ownerOnly && !isOwner) return null;
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={isActive(item.to)} tooltip={item.title}>
                        {item.external ? (
                          <a href={item.to} target="_blank" rel="noreferrer">
                            <Icon className="h-4 w-4" />
                            <span>{item.title}</span>
                          </a>
                        ) : (
                          <Link to={item.to}>
                            <Icon className="h-4 w-4" />
                            <span>{item.title}</span>
                          </Link>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-white/10 p-3">
        <div className="mb-2 min-w-0">
          <p className="truncate text-xs text-slate-400">{email}</p>
          <p className="text-[11px] font-medium text-yellow-400">{isOwner ? "Owner" : "Admin"}</p>
        </div>
        <Button variant="outline" size="sm" onClick={signOut} className="w-full">
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
