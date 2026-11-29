"use client";

import { useEffect, useRef, type ChangeEvent, type ClipboardEvent } from "react";
import { normalizeOtp, shouldFireComplete } from "@/lib/auth-client";

type OtpDigitInputProps = {
  value: string;
  onChange: (next: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  hasError?: boolean;
  id?: string;
  "aria-describedby"?: string;
};

export default function OtpDigitInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled = false,
  autoFocus = true,
  hasError = false,
  id,
  "aria-describedby": describedBy,
}: OtpDigitInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const onCompleteRef = useRef(onComplete);
  const lastFired = useRef<string | null>(null);
  const wasDisabled = useRef(disabled);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  useEffect(() => {
    if (value.length < length) {
      lastFired.current = null;
    } else if (shouldFireComplete(value, length, lastFired.current)) {
      lastFired.current = value;
      onCompleteRef.current?.(value);
    }
  }, [value, length]);

  useEffect(() => {
    if (wasDisabled.current && !disabled && autoFocus) inputRef.current?.focus();
    wasDisabled.current = disabled;
  }, [disabled, autoFocus]);

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const digits = normalizeOtp(e.clipboardData.getData("text")).slice(0, length);
    if (!digits) return;
    onChange(digits);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(normalizeOtp(e.target.value).slice(0, length));
  };

  const active = disabled ? -1 : Math.min(value.length, length - 1);

  return (
    <div className={`otp-field${hasError ? " otp-field--error" : ""}`} style={{ ["--otp-length" as string]: length }}>
      <div className="otp-field-cells" aria-hidden="true">
        {Array.from({ length }, (_, i) => (
          <span key={i} className={`otp-field-cell${i === active ? " is-active" : ""}`} />
        ))}
      </div>
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern={String.raw`\d{${length}}`}
        maxLength={length}
        value={value}
        onChange={handleChange}
        onPaste={handlePaste}
        disabled={disabled}
        aria-label="One-time code"
        aria-describedby={describedBy}
        aria-invalid={hasError || undefined}
        spellCheck={false}
        className="otp-field-input"
      />
    </div>
  );
}
