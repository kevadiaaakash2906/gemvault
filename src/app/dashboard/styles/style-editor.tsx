"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { deleteStyle, saveStyle, uploadStylePhoto } from "@/app/actions/styles";
import type { ActionResult } from "@/app/actions/auth";
import { styleSchema, type StyleValues } from "@/lib/validation";
import { shrinkImage } from "@/lib/shrink";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Button, Field, Notice } from "@/components/ui";
import { normalizeJewelryType } from "@/lib/jewelry-types";
import { JewelryTypeSelect } from "@/components/jewelry-type-select";
import { DiamondShapePicker } from "@/components/diamond-shape-picker";
import { MediaPanel, type StyleMediaView } from "./media-panel";

export function StyleEditor({
  initial, isNew, photoUrl, orderCount, canDelete, media,
}: { initial: StyleValues; isNew: boolean; photoUrl: string | null; orderCount: number; canDelete: boolean; media?: StyleMediaView[] }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string>();
  const [pending, start] = useTransition();
  const { register, control, setValue, handleSubmit, formState: { errors } } = useForm<StyleValues>({ resolver: zodResolver(styleSchema), defaultValues: { ...initial, jewelry_type: normalizeJewelryType(initial.jewelry_type) } });
  const shape = useWatch({ control, name: "diamond_shape" }) ?? "";
  useEffect(() => { register("diamond_shape"); }, [register]);   // the picker sets this value itself

  const onSubmit = (values: StyleValues) =>
    start(async () => {
      setServerError(undefined);
      const r = await saveStyle(values);
      if (r.error) return setServerError(r.error);
      router.push(isNew && r.id ? `/dashboard/styles?edit=${r.id}` : "/dashboard/styles");
      router.refresh();
    });

  return (
    <VStack gap={5} className="max-w-2xl">
      <Card padding={6}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {serverError && <Notice tone="error">{serverError}</Notice>}
        <input type="hidden" {...register("id")} />
        <Field id="style_no" label="Style No." readOnly={!isNew} hint={isNew ? "The number cannot be changed later." : "The style number cannot be changed."} error={errors.style_no?.message} {...register("style_no")} />
        <Grid columns={{ minWidth: 200, repeat: "fit" }} gap={4}>
          <JewelryTypeSelect current={initial.jewelry_type} error={errors.jewelry_type?.message} {...register("jewelry_type")} />
          <DiamondShapePicker id="diamond_shape" value={shape} error={errors.diamond_shape?.message}
            onChange={(v) => setValue("diamond_shape", v, { shouldDirty: true })} />
        </Grid>
        <Text type="supporting" color="secondary" display="block">New orders with this style number fill these in for you. Old orders keep what they were saved with.</Text>
        <HStack gap={3}>
          <Button type="submit" loading={pending}>{isNew ? "Save and add photo" : "Save"}</Button>
          <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/styles")}>Back</Button>
        </HStack>
      </form>
      </Card>

      {initial.id && <PhotoPanel styleId={initial.id} photoUrl={photoUrl} />}
      {initial.id && media && <MediaPanel styleId={initial.id} media={media} />}

      {initial.id && canDelete && (
        <DeleteStyle styleId={initial.id} orderCount={orderCount} />
      )}
    </VStack>
  );
}

function PhotoPanel({ styleId, photoUrl }: { styleId: string; photoUrl: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [blobs, setBlobs] = useState<{ photo: Blob; thumb: Blob } | null>(null);
  const [msg, setMsg] = useState<ActionResult>();
  const [pending, start] = useTransition();

  const choose = async (file: File | undefined) => {
    setMsg(undefined);
    setBlobs(null);
    setPreview(null);
    if (!file) return;
    try {
      const [photo, thumb] = await Promise.all([shrinkImage(file, 1200, 0.82), shrinkImage(file, 240, 0.75)]);
      setBlobs({ photo, thumb });
      setPreview(URL.createObjectURL(photo));
    } catch {
      setMsg({ error: "That photo could not be read. Try another one." });
    }
  };

  const upload = () =>
    start(async () => {
      if (!blobs) return;
      const fd = new FormData();
      fd.set("styleId", styleId);
      fd.set("photo", new File([blobs.photo], "photo.jpg", { type: "image/jpeg" }));
      fd.set("thumb", new File([blobs.thumb], "thumb.jpg", { type: "image/jpeg" }));
      const r = await uploadStylePhoto(fd);
      setMsg(r);
      if (r.success) { setBlobs(null); setPreview(null); if (input.current) input.current.value = ""; router.refresh(); }
    });

  const shown = preview ?? photoUrl;
  return (
    <Card padding={6}>
    <VStack gap={4} as="section" aria-labelledby="photo">
      <Heading level={2} id="photo">Photo</Heading>
      {shown ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown} alt="Style photo" className="max-h-80 w-auto self-start rounded-ax-element object-contain" />
      ) : (
        <Text color="secondary">No photo yet.</Text>
      )}
      <VStack gap={1}>
        <label htmlFor="photo-file" className="text-sm font-medium text-ax-text">Choose a photo (it is shrunk automatically)</label>
        <input id="photo-file" ref={input} type="file" accept="image/*" onChange={(e) => choose(e.target.files?.[0])} className="block min-h-11 text-sm text-ax-text" />
      </VStack>
      {blobs && (
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button type="button" onClick={upload} loading={pending}>Save this photo</Button>
          <Text type="supporting" color="secondary">{Math.round(blobs.photo.size / 1024)} KB after shrinking</Text>
        </HStack>
      )}
      {msg?.error && <Notice tone="error">{msg.error}</Notice>}
      {msg?.success && <Notice tone="success">{msg.success}</Notice>}
    </VStack>
    </Card>
  );
}

function DeleteStyle({ styleId, orderCount }: { styleId: string; orderCount: number }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  if (orderCount > 0) return <Text type="supporting" color="secondary">Used by {orderCount} {orderCount === 1 ? "order" : "orders"}, so it cannot be deleted.</Text>;
  return (
    <VStack gap={2} hAlign="start">
      <Button type="button" variant="danger" loading={pending}
        onClick={() => window.confirm("Delete this style and its photo? A copy is kept in the audit log.") && start(async () => {
          const r = await deleteStyle(styleId);
          if (r.error) setError(r.error); else { router.push("/dashboard/styles"); router.refresh(); }
        })}>
        Delete this style
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
    </VStack>
  );
}
