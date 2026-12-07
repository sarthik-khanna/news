import type { Metadata } from "next";
import { PublishForm } from "@/components/admin/publish-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { categoryLabels } from "@/lib/admin/dashboard";
import { requireAdmin } from "@/lib/admin/guard";
import { getDictionary } from "@/lib/i18n";
import { getNewsroomStrings } from "@/lib/newsroom/strings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Write a story" };

export default async function PublishPage() {
  await requireAdmin();
  const strings = getNewsroomStrings("en");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{strings.publish}</CardTitle>
        <CardDescription>{strings.intro}</CardDescription>
      </CardHeader>
      <CardContent>
        <PublishForm strings={strings} categoryLabels={categoryLabels()} siteName={getDictionary("en").site.name} />
      </CardContent>
    </Card>
  );
}
