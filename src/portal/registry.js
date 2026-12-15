import { lazy } from "react";
import { Building2, LayoutDashboard, Users, Receipt, KeyRound, ScrollText, Settings, BarChart3, FileText, HeartHandshake, LifeBuoy, Megaphone, Contact, Mail, Workflow, Ticket as TicketIcon, Rocket, Inbox as InboxIcon, Filter, FormInput, ListFilter } from "lucide-react";

// THE place that decides what each role can open. To add a role: add a row to `roles` in the
// database (supabase/migrations), then add its entry here. Pages are code-split per screen, so a
// funder never downloads the admin screens. Real security is the database policies, not this file.
const page = (f) => lazy(f);
const Settings_ = page(() => import("./pages/shared/Settings"));
const Tickets = page(() => import("./pages/support/Tickets"));
const Ticket = page(() => import("./pages/support/Ticket"));
const InvoiceView = page(() => import("./pages/shared/InvoiceView"));

// Admin-only marketing suite. `group` puts them under one heading in the sidebar.
const M = (f) => page(f);
const MARKETING = [
  { group: "Marketing", path: "inbox", label: "Inbox", icon: InboxIcon, component: M(() => import("./pages/marketing/Inbox")) },
  { group: "Marketing", path: "marketing", label: "Marketing", icon: Megaphone, component: M(() => import("./pages/marketing/Overview")) },
  { group: "Marketing", path: "marketing/contacts", label: "Contacts", icon: Contact, component: M(() => import("./pages/marketing/Contacts")) },
  { path: "marketing/contacts/:id", component: M(() => import("./pages/marketing/ContactDetail")), nav: "marketing/contacts" },
  { group: "Marketing", path: "marketing/audience", label: "Lists and segments", icon: ListFilter, component: M(() => import("./pages/marketing/Audience")) },
  { group: "Marketing", path: "marketing/campaigns", label: "Campaigns", icon: Mail, component: M(() => import("./pages/marketing/Campaigns")) },
  { path: "marketing/campaigns/:id", component: M(() => import("./pages/marketing/Campaign")), nav: "marketing/campaigns" },
  { group: "Marketing", path: "marketing/automations", label: "Automations", icon: Workflow, component: M(() => import("./pages/marketing/Automations")) },
  { path: "marketing/automations/:id", component: M(() => import("./pages/marketing/Automation")), nav: "marketing/automations" },
  { group: "Marketing", path: "marketing/coupons", label: "Coupons", icon: TicketIcon, component: M(() => import("./pages/marketing/Coupons")) },
  { group: "Marketing", path: "marketing/preorders", label: "Pre-orders", icon: Rocket, component: M(() => import("./pages/marketing/Offers")) },
  { group: "Marketing", path: "marketing/funnels", label: "Funnels", icon: Filter, component: M(() => import("./pages/marketing/Funnels")) },
  { path: "marketing/funnels/:id", component: M(() => import("./pages/marketing/Funnel")), nav: "marketing/funnels" },
  { group: "Marketing", path: "marketing/forms", label: "Forms", icon: FormInput, component: M(() => import("./pages/marketing/Forms")) },
  { group: "Marketing", path: "marketing/settings", label: "Email settings", icon: Settings, component: M(() => import("./pages/marketing/MkSettings")) },
];

export const ROLES = {
  staff: {
    label: "Staff",
    routes: [
      { path: "", label: "Inbox", icon: InboxIcon, component: M(() => import("./pages/marketing/Inbox")) },
      { path: "settings", label: "Settings", icon: Settings, component: Settings_ },
    ],
  },
  admin: {
    label: "Administrator",
    routes: [
      { path: "", label: "Overview", icon: LayoutDashboard, component: page(() => import("./pages/admin/Overview")) },
      { path: "funders", label: "Funders", icon: HeartHandshake, component: page(() => import("./pages/admin/Orgs")), props: { type: "funder" } },
      { path: "funders/:id", component: page(() => import("./pages/admin/OrgDetail")), props: { type: "funder" }, nav: "funders" },
      { path: "subscribers", label: "Subscribers", icon: Users, component: page(() => import("./pages/admin/Orgs")), props: { type: "subscriber" } },
      { path: "subscribers/:id", component: page(() => import("./pages/admin/OrgDetail")), props: { type: "subscriber" }, nav: "subscribers" },
      { path: "clients", label: "Clients", icon: Building2, component: page(() => import("./pages/admin/Clients")) },
      { path: "invoices", label: "Invoices", icon: Receipt, component: page(() => import("./pages/admin/Invoices")) },
      { path: "invoices/:id", component: InvoiceView, nav: "invoices" },
      { path: "keys", label: "Activation keys", icon: KeyRound, component: page(() => import("./pages/admin/Keys")) },
      { path: "support", label: "Tickets", icon: LifeBuoy, component: Tickets },
      { path: "support/:id", component: Ticket, nav: "support" },
      ...MARKETING,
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
      { path: "support", label: "Support", icon: LifeBuoy, component: Tickets },
      { path: "support/:id", component: Ticket, nav: "support" },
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
      { path: "support", label: "Support", icon: LifeBuoy, component: Tickets },
      { path: "support/:id", component: Ticket, nav: "support" },
      { path: "settings", label: "Settings", icon: Settings, component: Settings_ },
    ],
  },
};
