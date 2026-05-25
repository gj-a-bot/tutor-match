"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { HOT_SEARCHES } from "@/lib/constants";
import { useDebounce } from "@/hooks/use-debounce";
import { Box } from "@/components/ui/box";

interface SearchBarProps {
  placeholder?: string;
  paramKey?: string;
  debounceMs?: number;
}

function SearchBarComponent({
  placeholder = "搜索方向、学校、关键词…",
  paramKey = "q",
  debounceMs = 400,
}: SearchBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get(paramKey) || "";
  const [query, setQuery] = useState(urlQ);
  const debouncedQuery = useDebounce(query, debounceMs);
  const lastPushedRef = useRef(urlQ);

  useEffect(() => {
    setQuery(urlQ);
    lastPushedRef.current = urlQ;
  }, [urlQ]);

  const pushQuery = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (trimmed === lastPushedRef.current.trim()) return;

      const params = new URLSearchParams(searchParams.toString());
      if (trimmed) {
        params.set(paramKey, trimmed);
      } else {
        params.delete(paramKey);
      }
      params.delete("page");
      const qs = params.toString();
      lastPushedRef.current = trimmed;
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams, paramKey]
  );

  useEffect(() => {
    const next = debouncedQuery.trim();
    if (next === urlQ.trim()) return;
    pushQuery(debouncedQuery);
  }, [debouncedQuery, urlQ, pushQuery]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    pushQuery(query);
  };

  return (
    <Box className="w-full">
      <form onSubmit={onSubmit} className="flex gap-2">
        <Box className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="h-12 pl-10 text-base rounded-xl border-gray-200 bg-white focus-visible:ring-[#FFD54F] focus-visible:ring-2"
          />
        </Box>
        <Button type="submit" variant="boss" size="lg" className="hidden sm:inline-flex px-8">
          搜索
        </Button>
      </form>
      <Box className="mt-3 hidden sm:flex flex-wrap items-center gap-2">
        <span className="text-xs text-gray-400">热门搜索：</span>
        {HOT_SEARCHES.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => {
              setQuery(term);
              pushQuery(term);
            }}
            className="rounded-full bg-gray-50 px-3 py-1 text-xs text-gray-600 hover:bg-[#E8FFF3] hover:text-[#00A35C] transition-colors"
          >
            {term}
          </button>
        ))}
      </Box>
    </Box>
  );
}

export const SearchBar = memo(SearchBarComponent);
