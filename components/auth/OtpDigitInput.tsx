"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ClipboardEvent, type MouseEvent } from "react";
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
  const [focused, setFocused] = useState(false);
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null);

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

  const syncSelection = () => {
    const el = inputRef.current;
    if (!el) return;
    setSelection({
      start: el.selectionStart ?? el.value.length,
      end: el.selectionEnd ?? el.value.length,
    });
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const digits = normalizeOtp(e.clipboardData.getData("text")).slice(0, length);
    if (!digits) return;
    onChange(digits);
    setSelection({ start: digits.length, end: digits.length });
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const next = normalizeOtp(e.target.value).slice(0, length);
    onChange(next);
    const caret = Math.min(e.target.selectionStart ?? next.length, next.length);
    setSelection({ start: caret, end: caret });
  };

  const handleFocus = () => {
    setFocused(true);
    const el = inputRef.current;
    if (el && el.selectionStart === el.selectionEnd) {
      const end = el.value.length;
      el.setSelectionRange(end, end);
    }
    syncSelection();
  };

  const handleBlur = () => {
    setFocused(false);
    setSelection(null);
  };

  const handleClick = (e: MouseEvent<HTMLInputElement>) => {
    const el = inputRef.current;
    if (!el) return;
    if (e.detail === 1 && el.selectionStart === el.selectionEnd) {
      const end = el.value.length;
      el.setSelectionRange(end, end);
    }
    syncSelection();
  };

  const selStart = Math.min(selection?.start ?? value.length, value.length);
  const selEnd = Math.min(selection?.end ?? value.length, value.length);
  const hasRange = focused && !disabled && selStart !== selEnd;
  const active = disabled || hasRange ? -1 : Math.min(focused ? selStart : value.length, length - 1);

  return (
    <div
      className={`otp-field${hasError ? " otp-field--error" : ""}${disabled ? " otp-field--disabled" : ""}`}
      style={{ ["--otp-length" as string]: length }}
    >
      <div className="otp-field-cells" aria-hidden="true">
        {Array.from({ length }, (_, i) => {
          const char = value[i] ?? "";
          const isSelected = hasRange && i >= selStart && i < selEnd;
          const isActive = i === active;
          const showCaret = focused && !disabled && !hasRange && isActive && !char;
          return (
            <span
              key={i}
              className={`otp-field-cell${char ? " is-filled" : ""}${isActive ? " is-active" : ""}${isSelected ? " is-selected" : ""}`}
            >
              {char ? (
                <span className="otp-field-char">{char}</span>
              ) : showCaret ? (
                <span className="otp-field-caret" />
              ) : null}
            </span>
          );
        })}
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
        onFocus={handleFocus}
        onBlur={handleBlur}
        onSelect={syncSelection}
        onKeyUp={syncSelection}
        onClick={handleClick}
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
