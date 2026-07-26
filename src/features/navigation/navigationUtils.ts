import { normalizeAppRole } from "@/constants/roles";
import type { NavConfig, NavGroup, NavItem } from "./types";

export function isNavGroup(item: NavItem | NavGroup): item is NavGroup {
  return "items" in item;
}

export function normalizeRoleKey(role?: string | null) {
  return normalizeAppRole(role);
}

export function prettifyRoleLabel(role?: string | null) {
  const normalized = String(role || "").trim();
  if (!normalized) return "User";
  return normalized
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function dedupeNavConfig(items: NavConfig): NavConfig {
  const seenItemKey = new Set<string>();
  const seenItemLabel = new Set<string>();
  const seenGroupLabel = new Set<string>();

  return items
    .map((item) => {
      if (isNavGroup(item)) {
        const normalizedGroupLabel = item.label.trim().toLowerCase();
        if (seenGroupLabel.has(normalizedGroupLabel)) return null;
        seenGroupLabel.add(normalizedGroupLabel);

        const childSeen = new Set<string>();
        const children = item.items.filter((child) => {
          const childKey = `${child.href}:${child.objectName ?? child.label}`;
          const childLabel = child.label.trim().toLowerCase();
          if (
            childSeen.has(childKey) ||
            seenItemKey.has(childKey) ||
            seenItemLabel.has(childLabel)
          ) return false;
          childSeen.add(childKey);
          seenItemKey.add(childKey);
          seenItemLabel.add(childLabel);
          return true;
        });

        return children.length ? { ...item, items: children } : null;
      }

      const itemKey = `${item.href}:${item.objectName ?? item.label}`;
      const itemLabel = item.label.trim().toLowerCase();
      if (seenItemKey.has(itemKey) || seenItemLabel.has(itemLabel)) return null;
      seenItemKey.add(itemKey);
      seenItemLabel.add(itemLabel);
      return item;
    })
    .filter(Boolean) as NavConfig;
}
