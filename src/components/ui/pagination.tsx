import Link from "next/link";
import { Button } from "@/components/ui/button";

interface PaginationProps {
  page: number;
  totalPages: number;
  buildPageUrl: (page: number) => string;
}

export function Pagination({ page, totalPages, buildPageUrl }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={buildPageUrl(page - 1)}>
          <Button variant="outline" size="sm">
            上一页
          </Button>
        </Link>
      )}
      <span className="px-3 text-sm text-gray-500">
        第 {page} / {totalPages} 页
      </span>
      {page < totalPages && (
        <Link href={buildPageUrl(page + 1)}>
          <Button variant="outline" size="sm">
            下一页
          </Button>
        </Link>
      )}
    </div>
  );
}
