"use client";

import { useState, useTransition } from "react";
import { Button } from "@astryxdesign/core/Button";
import { ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { renameUser, setUserActive, setUserRole } from "@/app/actions/team";
import { ROLES, ROLE_LABEL, type Role } from "@/lib/permissions";
import { Notice } from "@/components/ui";

type Props = { userId: string; email: string; name: string | null; role: Role | null; active: boolean; isSelf: boolean };

/** One person on the Team page: who they are and their role, then (for everyone but you) role and access controls, and a rename. */
export function TeamRow({ userId, email, name, role, active, isSelf }: Props) {
  const [choice, setChoice] = useState<Role | "">(role ?? "");
  const [message, setMessage] = useState<{ error?: string; success?: string }>();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(name ?? "");
  const who = name || email;

  const saveName = () =>
    startTransition(async () => {
      const r = await renameUser({ userId, name: nameInput });
      setMessage(r);
      if (!r.error) setEditing(false);
    });

  const saveRole = () => {
    if (!choice) return setMessage({ error: "Choose a role first." });
    if (!window.confirm(`Make ${who} ${ROLE_LABEL[choice]}?`)) return;
    startTransition(async () => setMessage(await setUserRole({ userId, role: choice })));
  };

  const toggleActive = () => {
    const verb = active ? "Deactivate" : "Activate";
    if (!window.confirm(`${verb} ${who}?`)) return;
    startTransition(async () => setMessage(await setUserActive({ userId, active: !active })));
  };

  const rename = <Button label={name ? "Rename" : "Give a name"} variant="secondary" onClick={() => { setNameInput(name ?? ""); setMessage(undefined); setEditing(true); }} />;

  return (
    <ListItem
      align="start"
      label={isSelf ? `${who} (you)` : who}
      description={
        <VStack gap={3} as="span">
          <HStack gap={1.5} vAlign="center" wrap="wrap" as="span">
            <Text type="supporting" color="secondary">
              {name ? `${email} · ` : ""}{role ? ROLE_LABEL[role] : "No role yet"}{!active && " · Deactivated"}
            </Text>
          </HStack>

          {!isSelf && (
            <HStack gap={2} vAlign="end" wrap="wrap" as="span">
              <Selector
                label={`Role for ${who}`}
                isLabelHidden
                placeholder="Choose role"
                value={choice || undefined}
                options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
                onChange={(v) => setChoice((v ?? "") as Role | "")}
              />
              {choice !== (role ?? "") && <Button label="Save role" variant="primary" isLoading={pending} onClick={saveRole} />}
              <Button label={active ? "Deactivate" : "Activate"} variant={active ? "destructive" : "secondary"} isLoading={pending} onClick={toggleActive} />
              {!editing && rename}
            </HStack>
          )}

          {editing ? (
            <HStack gap={2} vAlign="end" wrap="wrap" as="span">
              <TextInput
                label={`Name shown for ${email}`}
                description="Leave it empty to show the email again."
                value={nameInput}
                autoComplete="off"
                placeholder="For example: Arpan"
                onChange={setNameInput}
              />
              <Button label="Save name" variant="primary" isLoading={pending} onClick={saveName} />
              <Button label="Cancel" variant="ghost" onClick={() => setEditing(false)} />
            </HStack>
          ) : isSelf && <HStack as="span">{rename}</HStack>}

          {message?.error && <Notice tone="error">{message.error}</Notice>}
          {message?.success && <Notice tone="success">{message.success}</Notice>}
        </VStack>
      }
    />
  );
}
