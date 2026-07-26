import {
  isNavGroup,
  type NavGroup,
  type NavItem,
} from "@/features/navigation/roleNavigation";

export function dedupeNav(
  items: Array<NavItem | NavGroup>,
): Array<NavItem | NavGroup> {
  const seenItemKey = new Set<string>();
  const seenItemLabel = new Set<string>();
  const seenGroupLabel = new Set<string>();

  return items
    .map((item) => {
      if (isNavGroup(item)) {
        if (seenGroupLabel.has(item.label)) {
          return null;
        }
        seenGroupLabel.add(item.label);

        const childSeen = new Set<string>();
        const children = item.items.filter((child) => {
          const childKey = `${child.href}:${child.objectName ?? child.label}`;
          const childLabel = child.label.trim().toLowerCase();
          if (
            childSeen.has(childKey) ||
            seenItemKey.has(childKey) ||
            seenItemLabel.has(childLabel)
          ) {
            return false;
          }
          childSeen.add(childKey);
          seenItemKey.add(childKey);
          seenItemLabel.add(childLabel);
          return true;
        });

        if (children.length === 0) {
          return null;
        }
        return { ...item, items: children };
      }

      const itemKey = `${item.href}:${item.objectName ?? item.label}`;
      const itemLabel = item.label.trim().toLowerCase();
      if (seenItemKey.has(itemKey) || seenItemLabel.has(itemLabel)) {
        return null;
      }
      seenItemKey.add(itemKey);
      seenItemLabel.add(itemLabel);
      return item;
    })
    .filter(Boolean) as Array<NavItem | NavGroup>;
}
