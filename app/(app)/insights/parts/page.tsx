import { PartsTable } from "@/components/PartsTable";
import { getDashboardData } from "@/lib/dataService";

export const dynamic = "force-dynamic";

export default async function PartsInsightPage() {
  const data = await getDashboardData();

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="font-display text-2xl text-foreground sm:text-3xl">Toàn bộ linh kiện</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Nhấp đúp vào một dòng để xem chi tiết cơ cấu chi phí của chi tiết đó.
        </p>
      </div>
      <PartsTable parts={data.aggregates.parts} />
    </div>
  );
}
