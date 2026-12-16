"use client";

import { Eye, List, ListOrdered, Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { FormattedDescription } from "@/components/FormattedDescription";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface DescriptionEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  labelClassName?: string;
  textareaClassName?: string;
  placeholder?: string;
}

export function DescriptionEditor({
  id,
  value,
  onChange,
  disabled = false,
  labelClassName,
  textareaClassName = "min-h-28 bg-card leading-relaxed",
  placeholder = "Describe this product...\n- Bullet point\n1. Numbered point",
}: DescriptionEditorProps) {
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertListLine = (type: "bullet" | "number") => {
    const el = textareaRef.current;
    const prefix =
      type === "bullet"
        ? "- "
        : `${
            (value.match(/^\s*\d+[.)]\s/gm)?.length ?? 0) + 1
          }. `;

    if (!el) {
      const sep = value && !value.endsWith("\n") ? "\n" : "";
      onChange(`${value}${sep}${prefix}`);
      return;
    }

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const needsNewline = before.length > 0 && !before.endsWith("\n");
    const insertion = `${needsNewline ? "\n" : ""}${prefix}`;
    const next = `${before}${insertion}${after}`;
    onChange(next);

    requestAnimationFrame(() => {
      el.focus();
      const cursor = before.length + insertion.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className={labelClassName}>
          Description
        </Label>
        <div className="flex items-center gap-1">
          {!showPreview && (
            <>
              <button
                type="button"
                disabled={disabled}
                onClick={() => insertListLine("bullet")}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-50 cursor-pointer"
                title="Insert bullet point"
              >
                <List className="h-3 w-3" />
                Bullet
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => insertListLine("number")}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-50 cursor-pointer"
                title="Insert numbered item"
              >
                <ListOrdered className="h-3 w-3" />
                Numbered
              </button>
            </>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowPreview((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-50 cursor-pointer"
          >
            {showPreview ? (
              <>
                <Pencil className="h-3 w-3" />
                Edit
              </>
            ) : (
              <>
                <Eye className="h-3 w-3" />
                Preview
              </>
            )}
          </button>
        </div>
      </div>

      {showPreview ? (
        <div className="min-h-28 rounded-lg border border-border bg-muted/30 p-3">
          {value.trim() ? (
            <FormattedDescription text={value} />
          ) : (
            <p className="text-xs italic text-muted-foreground">
              Nothing to preview yet.
            </p>
          )}
        </div>
      ) : (
        <Textarea
          ref={textareaRef}
          id={id}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className={textareaClassName}
        />
      )}

      <p className="text-[11px] text-muted-foreground">
        Start lines with <code className="font-mono">-</code> for bullets or{" "}
        <code className="font-mono">1.</code> for numbered lists.
      </p>
    </div>
  );
}
