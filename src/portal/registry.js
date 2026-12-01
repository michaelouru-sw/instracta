import { lazy } from "react";
import { LayoutDashboard, Building2, Users, Receipt, KeyRound, ScrollText, Settings, BarChart3, FileText, HeartHandshake } from "lucide-react";

// THE place that decides what each role can open. To add a role: add a row to `roles` in the
// database (supabase/migrations), then add its entry here. Pages are code-split per screen, so a
// funder never downloads the admin screens. Real security is the database policies, not this file.
const page = (f) => lazy(f);
const Settings_ = page(() => import("./pages/shared/Settings"));
const InvoiceView = page(() => import("./pages/shared/InvoiceView"));

export const ROLES = {
  admin: {
    label: "Administrator",
    routes: [
      { path: "", label: "Overview", icon: LayoutDashboard, component: page(() => import("./pages/admin/Overview")) },
      { path: "funders", label: "Funders", icon: HeartHandshake, component: page(() => import("./pages/admin/Orgs")), props: { type: "funder" } },
      { path: "funders/:id", component: page(() => import("./pages/admin/OrgDetail")), props: { type: "funder" }, nav: "funders" },
      { path: "subscribers", label: "Subscribers", icon: Users, component: page(() => import("./pages/admin/Orgs")), props: { type: "subscriber" } },
      { path: "subscribers/:id", component: page(() => import("./pages/admin/OrgDetail")), props: { type: "subscriber" }, nav: "subscribers" },
      { path: "invoices", label: "Invoices", icon: Receipt, component: page(() => import("./pages/admin/Invoices")) },
      { path: "invoices/:id", component: InvoiceView, nav: "invoices" },
      { path: "keys", label: "Activation keys", icon: KeyRound, component: page(() => import("./pages/admin/Keys")) },
      { path: "audit", label: "Audit log", icon: ScrollText, component: page(() => import("./pages/admin/Audit")) },
      { path: "settings", label: "Settings", icon: Settings, component: Settings_ },
    ],
  },
  funder: {
    label: "Funder",
    routes: [
      { path: "", label: "Overview", icon: LayoutDashboard, component: page(() => import("./pages/funder/Overview")) },
      { path: "impact", label: "Impact and reach", icon: BarChart3, component: page(() => import("./pages/funder/Impact")) },
      { path: "reports", label: "Reports", icon: FileText, component: page(() => import("./pages/funder/Reports")) },
      { path: "settings", label: "Settings", icon: Settings, component: Settings_ },
    ],
  },
  subscriber: {
    label: "Subscriber",
    routes: [
      { path: "", label: "Overview", icon: LayoutDashboard, component: page(() => import("./pages/subscriber/Overview")) },
      { path: "keys", label: "Licence keys", icon: KeyRound, component: page(() => import("./pages/subscriber/Keys")) },
      { path: "invoices", label: "Invoices", icon: Receipt, component: page(() => import("./pages/subscriber/Invoices")) },
      { path: "invoices/:id", component: InvoiceView, nav: "invoices" },
      { path: "settings", label: "Settings", icon: Settings, component: Settings_ },
    ],
  },
};
