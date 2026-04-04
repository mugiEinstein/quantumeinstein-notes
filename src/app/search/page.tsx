import SearchPageClient from "@/components/SearchPageClient";
import { getSearchIndex } from "@/lib/search-index";

export const dynamic = "force-static";

export default function SearchPage() {
  const items = getSearchIndex();

  return <SearchPageClient items={items} />;
}
