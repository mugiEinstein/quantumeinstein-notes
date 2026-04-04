import SearchPageClient from "@/components/SearchPageClient";
import { getSearchIndex } from "@/lib/search-index";

type PageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function SearchPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const items = getSearchIndex();
  const initialQuery = params.q ?? "";

  return <SearchPageClient items={items} initialQuery={initialQuery} />;
}
