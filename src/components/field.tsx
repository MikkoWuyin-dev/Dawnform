import { useId, type ReactNode } from "react";

export interface FieldControlProps {
  id: string;
  required?: boolean;
  "aria-required"?: true;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}

export interface FieldProps {
  /** Visible label for the control. */
  label: ReactNode;
  /** Render-prop receives a stable id and the accessibility relationships to apply to the control. */
  children: (controlProps: FieldControlProps) => ReactNode;
  /** Optional id override. */
  id?: string;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  className?: string;
}

/** Label, help, and validation wrapper that supplies complete control attributes. */
export function Field({
  label,
  children,
  id: idProp,
  description,
  error,
  required = false,
  className = "",
}: FieldProps) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex w-full flex-col gap-1.5 ${className}`.trim()}>
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {required && <span aria-hidden="true" className="ml-1 text-danger-soft-foreground">*</span>}
      </label>
      {children({
        id,
        ...(required ? { required: true, "aria-required": true as const } : {}),
        ...(error ? { "aria-invalid": true as const } : {}),
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
      })}
      {description && <p id={descriptionId} className="text-xs text-muted">{description}</p>}
      {error && <p id={errorId} role="alert" className="text-xs text-danger-soft-foreground">{error}</p>}
    </div>
  );
}
