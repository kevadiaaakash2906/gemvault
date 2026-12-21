import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { BackLink } from "@/components/back-link";
import { KpiStrip } from "@/components/kpi";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { measureSpeed } from "@/lib/speed";

export const metadata: Metadata = { title: "Speed check" };
export const dynamic = "force-dynamic";

export default async function SpeedPage() {
  await requirePermission("settings.edit");
  const supabase = await createClient();
  const { runs, loginServer, loginLocal } = await measureSpeed(supabase);
  const region = process.env.VERCEL_REGION ?? "not running on Vercel";
  const dbFast = Math.max(...runs.slice(1)) < 60;
  const loginFast = loginLocal < 50;
  const dbVerdict = dbFast ? "Database questions are fast: the website and the database are close together." : "Database questions are slow: the website and the database are far apart. Moving the Vercel region next to Supabase should help.";
  const loginVerdict = loginFast
    ? "The login check is done on the website's own server, so it is fast."
    : "The login check still goes to Supabase every time, which is slow. Supabase needs its newer signing keys switched on (Project Settings, JWT Keys).";
  return (
    <VStack gap={5} className="max-w-2xl">
      <BackLink href="/dashboard/settings" label="Rates" />
      <PageHeader title="Speed check" description="Measured from the website's server, right now." />
      <KpiStrip
        label="Speed measurements"
        cards={[
          { label: "Website server region", value: region, sub: "where the site runs" },
          { label: "Login check used now", value: `${loginLocal} ms`, sub: "each page asks this", tone: loginFast ? undefined : "warn" },
          { label: "Login check the slow way", value: `${loginServer} ms`, sub: "asking Supabase directly" },
          { label: "Three database questions", value: `${runs.join(", ")} ms`, sub: "one after another", tone: dbFast ? undefined : "warn" },
        ]}
      />
      <Banner status={dbFast ? "success" : "warning"} collapsible={false} title={dbVerdict} />
      <Banner status={loginFast ? "success" : "warning"} collapsible={false} title={loginVerdict} />
      <Text type="supporting" color="secondary">The first database question is always slower because it opens the connection. Send me a screenshot of this page.</Text>
    </VStack>
  );
}
