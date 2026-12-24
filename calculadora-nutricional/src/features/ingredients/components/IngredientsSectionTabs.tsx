import Link from "next/link";
import { FileSearch, PackageSearch } from "lucide-react";

import { cn } from "@/lib/utils";

type IngredientsSectionTab = "ingredients" | "technical-sheets";

const tabs: Array<{
  value: IngredientsSectionTab;
  label: string;
  href: string;
  icon: typeof PackageSearch;
}> = [
  { value: "ingredients", label: "Meus ingredientes", href: "/dashboard/ingredients", icon: PackageSearch },
  { value: "technical-sheets", label: "Fichas técnicas", href: "/dashboard/ingredients/technical-sheets", icon: FileSearch },
];

export function IngredientsSectionTabs({
  activeTab,
  canUseIngredients,
  canUseTechnicalSheets,
}: {
  activeTab: IngredientsSectionTab;
  canUseIngredients: boolean;
  canUseTechnicalSheets: boolean;
}) {
  const visibleTabs = tabs.filter((tab) => (
    tab.value === "ingredients" ? canUseIngredients : canUseTechnicalSheets
  ));

  if (visibleTabs.length < 2) return null;

  return (
    <nav aria-label="Seção de ingredientes" className="flex flex-wrap gap-2 border-b pb-2">
      {visibleTabs.map(({ value, href, label, icon: Icon }) => (
        <Link
          key={value}
          href={href}
          aria-current={value === activeTab ? "page" : undefined}
          className={cn(
            "inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
            value === activeTab ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground"
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
