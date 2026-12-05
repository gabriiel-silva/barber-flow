import { AgendaView } from "@/components/agenda-view";

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ novo?: string }> }) {
  const params = await searchParams;
  return <AgendaView openInitially={params.novo === "1"} />;
}
