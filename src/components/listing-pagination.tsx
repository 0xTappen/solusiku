import Link from "next/link";
import { listingHref, type ListingParams } from "@/lib/listing";

export function ListingPagination({ path, params, page, total, pageSize = 12, label }: {
  path: string; params: ListingParams; page: number; total: number; pageSize?: number; label: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const numbers = [...new Set([1, page - 1, page, page + 1, pages])].filter(n => n > 0 && n <= pages).sort((a,b) => a-b);
  const href = (value: number) => listingHref(path, params, { page: String(value) });
  return <nav className="listing-pagination" aria-label={`Halaman ${label}`}>
    <p role="status">Menampilkan {total ? (page - 1) * pageSize + 1 : 0} sampai {Math.min(page * pageSize, total)} dari {total.toLocaleString("id-ID")} {label}</p>
    <div className="listing-page-controls">
      {page > 1 ? <Link id="pagination-previous" href={href(page-1)} prefetch={false} rel="prev">Sebelumnya</Link> : <span aria-disabled="true">Sebelumnya</span>}
      <span className="listing-page-mobile">{page} / {pages}</span>
      <div className="listing-page-numbers">{numbers.map((n,index)=><span key={n} className="listing-page-slot">{index > 0 && n - numbers[index-1] > 1 && <span aria-hidden="true">...</span>}<Link href={href(n)} prefetch={false} aria-label={`Halaman ${n}`} aria-current={n === page ? "page" : undefined}>{n}</Link></span>)}</div>
      {page < pages ? <Link id="pagination-next" href={href(page+1)} prefetch={false} rel="next">Berikutnya</Link> : <span aria-disabled="true">Berikutnya</span>}
    </div>
  </nav>;
}
