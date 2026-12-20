import { LayoutDashboard, CalendarDays, ListOrdered, FileText, CheckCircle2, AlertTriangle, Sparkles, Images, Lightbulb, LayoutTemplate, Hash, BarChart3, Inbox, Workflow, Link2, Bell, History, Settings } from "lucide-react";

export const NAV = [
  { group: "Main", items: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/calendar", label: "Calendar", icon: CalendarDays },
    { href: "/queue", label: "Publishing Queue", icon: ListOrdered },
    { href: "/drafts", label: "Drafts", icon: FileText },
    { href: "/published", label: "Published", icon: CheckCircle2 },
    { href: "/failed", label: "Failed Posts", icon: AlertTriangle },
  ]},
  { group: "Content", items: [
    { href: "/ai-studio", label: "AI Studio", icon: Sparkles },
    { href: "/media", label: "Media Library", icon: Images },
    { href: "/ideas", label: "Content Ideas", icon: Lightbulb },
    { href: "/templates", label: "Templates", icon: LayoutTemplate },
    { href: "/hashtags", label: "Hashtag Manager", icon: Hash },
  ]},
  { group: "Management", items: [
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/inbox", label: "Social Inbox", icon: Inbox },
    { href: "/automations", label: "Automations", icon: Workflow },
    { href: "/accounts", label: "Connected Accounts", icon: Link2 },
  ]},
  { group: "System", items: [
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/activity", label: "Activity Log", icon: History },
    { href: "/settings", label: "Settings", icon: Settings },
  ]},
] as const;
export const MOBILE_TABS = [
  { href: "/dashboard", label: "Home" }, { href: "/calendar", label: "Calendar" },
  { href: "/compose", label: "Create" }, { href: "/media", label: "Library" }, { href: "/settings", label: "More" },
] as const;
