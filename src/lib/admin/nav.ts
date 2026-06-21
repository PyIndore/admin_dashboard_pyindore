import type { IconType } from "react-icons";
import {
  FiAward,
  FiCalendar,
  FiFileText,
  FiGrid,
  FiHelpCircle,
  FiHome,
  FiInbox,
  FiLayout,
  FiLink,
  FiMessageSquare,
  FiSettings,
  FiTag,
  FiUsers,
} from "react-icons/fi";

export interface NavItem {
  href: string;
  label: string;
  icon: IconType;
}

export const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Overview", items: [{ href: "/", label: "Dashboard", icon: FiHome }] },
  {
    group: "Content",
    items: [
      { href: "/events", label: "Events", icon: FiCalendar },
      { href: "/posts", label: "Posts", icon: FiFileText },
      { href: "/members", label: "Members", icon: FiUsers },
      { href: "/testimonials", label: "Testimonials", icon: FiMessageSquare },
      { href: "/community-features", label: "Community Features", icon: FiGrid },
      { href: "/faq", label: "FAQ", icon: FiHelpCircle },
      { href: "/social-links", label: "Social Links", icon: FiLink },
      { href: "/inquiry-types", label: "Inquiry Types", icon: FiTag },
      { href: "/sponsors", label: "Sponsors", icon: FiAward },
    ],
  },
  {
    group: "Page",
    items: [
      { href: "/sections", label: "Page Sections", icon: FiLayout },
      { href: "/site", label: "Site Config", icon: FiSettings },
    ],
  },
  { group: "Inbox", items: [{ href: "/contact", label: "Contact", icon: FiInbox }] },
];
