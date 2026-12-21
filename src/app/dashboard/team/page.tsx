import type { Metadata } from "next";
import { Card } from "@astryxdesign/core/Card";
import { List } from "@astryxdesign/core/List";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TeamRow } from "./team-row";
import type { Role } from "@/lib/permissions";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const session = await requirePermission("team.manage");
  const supabase = await createClient();

  const [{ data: profiles }, { data: roles }] = await Promise.all([
    supabase.from("profiles").select("id,email,full_name,is_active").order("created_at"),
    supabase.from("user_roles").select("user_id,role"),
  ]);
  const roleOf = new Map((roles ?? []).map((r) => [r.user_id as string, r.role as Role]));
  const people = profiles ?? [];

  return (
    <VStack gap={5} className="max-w-4xl">
      <PageHeader title="Team" description="Add people in Supabase (Authentication, then Users), then give them a name and a role here. You cannot change your own role." />
      <Card padding={0}>
        {people.length === 0 ? (
          <VStack padding={6}><Text color="secondary">No accounts yet.</Text></VStack>
        ) : (
          <List hasDividers edge="padded" aria-label="Team">
            {people.map((p) => (
              <TeamRow key={p.id} userId={p.id} email={p.email} name={p.full_name} role={roleOf.get(p.id) ?? null} active={p.is_active} isSelf={p.id === session.userId} />
            ))}
          </List>
        )}
      </Card>
    </VStack>
  );
}
