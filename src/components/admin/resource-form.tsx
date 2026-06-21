"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { FiExternalLink } from "react-icons/fi";
import { ImageUpload } from "@/components/admin/image-upload";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { useToast } from "@/components/toast";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { saveResource } from "@/lib/admin/actions";
import { publishDraft } from "@/lib/admin/preview-channel";
import { type FieldDef, formFields, type ResourceConfig, toFormValues, toPayload } from "@/lib/admin/resources";

const PREVIEWABLE = new Set(["events", "posts"]);

function safePayload(config: ResourceConfig, values: Record<string, any>): Record<string, unknown> {
  try {
    return toPayload(config, values);
  } catch {
    return {};
  }
}

export function ResourceForm({ config, initial }: { config: ResourceConfig; initial?: Record<string, any> }) {
  const router = useRouter();
  const toast = useToast();
  const fields = formFields(config);
  const previewable = PREVIEWABLE.has(config.resource);
  const previewId = (initial?.id as string | undefined) ?? "new";

  const {
    register,
    control,
    handleSubmit,
    setError,
    watch,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Record<string, any>>({ defaultValues: toFormValues(config, initial) });

  // Publish unsaved edits so an open preview tab updates live (events/posts only).
  useEffect(() => {
    if (!previewable) return;
    publishDraft(config.resource, previewId, safePayload(config, getValues()));
    // eslint-disable-next-line react-hooks/incompatible-library -- watch() subscription feeds the live preview tab
    const sub = watch((v) => publishDraft(config.resource, previewId, safePayload(config, v as any)));
    return () => sub.unsubscribe();
  }, [previewable, config, previewId, watch, getValues]);

  function openPreview() {
    publishDraft(config.resource, previewId, safePayload(config, getValues()));
    window.open(`/preview/${config.resource}/${previewId}`, "_blank", "noopener");
  }

  async function onSubmit(values: Record<string, any>) {
    let payload: Record<string, unknown>;
    try {
      payload = toPayload(config, values);
    } catch {
      toast("A JSON field contains invalid JSON.", "error");
      return;
    }
    const res = await saveResource(config.resource, initial?.id as string | undefined, payload);
    if (res.ok) {
      toast(`${config.singular} saved.`);
      router.push(`/${config.resource}`);
      router.refresh();
      return;
    }
    if (res.fieldErrors) {
      for (const [k, msgs] of Object.entries(res.fieldErrors)) setError(k, { message: msgs.join(", ") });
    }
    toast(res.message || "Save failed.", "error");
  }

  let lastGroup: string | undefined;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="liquid-glass rounded-2xl p-6 max-w-2xl space-y-5">
      {config.slug && initial?.slug ? (
        <Field label="Slug" hint="Public URL segment. Changing it can break existing links.">
          <Input {...register("slug")} />
        </Field>
      ) : null}

      {fields.map((f) => {
        const groupHeading = f.group && f.group !== lastGroup ? f.group : null;
        lastGroup = f.group ?? lastGroup;
        const err = (errors[f.name]?.message as string | undefined) ?? undefined;
        return (
          <div key={f.name} className="space-y-5">
            {groupHeading && (
              <div className="text-[11px] font-semibold text-python-yellow uppercase tracking-widest pt-1">{groupHeading}</div>
            )}
            <Field label={f.label} required={f.required} description={f.description} hint={f.hint} error={err}>
              {renderInput(f, config.resource, { register, control, watch })}
            </Field>
          </div>
        );
      })}

      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push(`/${config.resource}`)}>
          Cancel
        </Button>
        {previewable && (
          <button
            type="button"
            onClick={openPreview}
            className="ml-auto inline-flex items-center gap-1.5 text-sm text-python-blue-bright hover:underline cursor-pointer"
          >
            <FiExternalLink className="w-3.5 h-3.5" /> Preview
          </button>
        )}
      </div>
    </form>
  );
}

function renderInput(
  f: FieldDef,
  resource: string,
  { register, control, watch }: { register: any; control: any; watch: any },
) {
  switch (f.type) {
    case "markdown":
      return <MarkdownEditor registration={register(f.name)} value={watch(f.name) ?? ""} placeholder={f.placeholder} />;
    case "image":
      return (
        <Controller
          name={f.name}
          control={control}
          render={({ field }) => <ImageUpload value={field.value} onChange={field.onChange} prefix={resource} />}
        />
      );
    case "textarea":
    case "json":
      return <Textarea {...register(f.name)} rows={f.type === "json" ? 5 : 4} placeholder={f.placeholder} />;
    case "select":
      return (
        <Select {...register(f.name)}>
          {f.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      );
    default:
      return (
        <Input
          type={f.type === "number" ? "number" : f.type === "datetime" ? "datetime-local" : f.type === "url" ? "url" : "text"}
          placeholder={f.placeholder}
          {...register(f.name)}
        />
      );
  }
}
