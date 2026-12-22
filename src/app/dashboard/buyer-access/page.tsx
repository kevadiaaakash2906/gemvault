import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { List } from "@astryxdesign/core/List";
import { VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BuyerAccessRow } from "@/components/buyer-access-row";

export const metadata: Metadata = { title: "Buyer access" };

export default async function BuyerAccessPage() {
  await requirePermission("team.manage");
  const supabase = await createClient();
  const [{ data: profiles, error }, { data: roles }, linkedRes, { data: buyers }, { data: interests }] = await Promise.all([
    supabase.from("profiles").select("id,email,full_name,is_active,created_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("user_roles").select("user_id"),
    supabase.from("buyer_accounts").select("user_id,show_prices,buyer_id"),
    supabase.from("buyers").select("id,name").order("name").limit(2000),
    supabase.rpc("access_request_interests"), // nothing before its database update: the line is simply not shown
  ]);
  // Before the buyer-portal database update there is no buyer_id column: fall back to the old list, without linking.
  const canLink = !linkedRes.error;
  const accounts: { user_id: string; show_prices: boolean; buyer_id?: string | null }[] =
    linkedRes.data ?? (await supabase.from("buyer_accounts").select("user_id,show_prices")).data ?? [];
  const team = new Set((roles ?? []).map((r) => String(r.user_id)));
  const account = new Map(accounts.map((a) => [String(a.user_id), Boolean(a.show_prices)] as const));
  const linked = new Map(accounts.map((a) => [String(a.user_id), a.buyer_id ?? null] as const));
  const buyerOptions = (buyers ?? []).map((b) => ({ id: String(b.id), name: String(b.name) }));
  const interest = new Map(((interests ?? []) as { user_id: string; interest: string }[]).map((i) => [i.user_id, i.interest] as const));
  const all = profiles ?? [];
  const pending = all.filter((p) => p.is_active && !team.has(p.id) && !account.has(p.id));
  const approved = all.filter((p) => account.has(p.id));

  const section = (id: string, title: string, people: typeof all, empty: string, isApproved: boolean) => (
    <VStack gap={3} as="section" aria-labelledby={id}>
      <Heading level={2} id={id}>{title} <Text color="secondary" hasTabularNumbers>({people.length})</Text></Heading>
      <Card padding={0}>
        {people.length === 0 ? (
          <VStack padding={5}><Text color="secondary">{empty}</Text></VStack>
        ) : (
          <List hasDividers edge="padded" aria-labelledby={id}>
            {people.map((p) => isApproved
              ? <BuyerAccessRow key={p.id} userId={p.id} name={p.full_name} email={p.email} approved showPrices={account.get(p.id) ?? false} buyers={canLink ? buyerOptions : undefined} buyerId={linked.get(p.id) ?? null} />
              : <BuyerAccessRow key={p.id} userId={p.id} name={p.full_name} email={p.email} approved={false} showPrices={false} interest={interest.get(p.id)} />)}
          </List>
        )}
      </Card>
    </VStack>
  );

  return (
    <VStack gap={6} className="max-w-4xl">
      <PageHeader
        title="Buyer access"
        description="Buyers sign up at /register with their email and a password. They see nothing until you approve them here. Link an approved buyer to their name in the books, and they can see their own memos, payments and balance under My account. People without a role who are not buyers (for example future staff) also appear in the waiting list, so approve only the buyers."
      />
      {error && <Banner status="error" collapsible={false} title="Could not load the list. Please refresh the page." />}
      {section("pending", "Waiting for approval", pending, "Nobody is waiting.", false)}
      {section("approved", "Approved buyers", approved, "No approved buyers yet.", true)}
    </VStack>
  );
}
