import { notFound } from "next/navigation";
import Console from "@/components/console";

export const instant = false;

const sections = new Set([
  "applications",
  "apis",
  "users",
  "roles",
  "connections",
  "actions",
  "logs",
  "quickstarts",
  "settings",
]);

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.has(section)) notFound();
  return <Console section={section} />;
}
