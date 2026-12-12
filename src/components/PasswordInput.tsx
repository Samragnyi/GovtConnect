"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  name?: string;
}

export function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  name,
}: PasswordInputProps) {
  // Independent per-field visibility state:
  // false => password hidden (type="password") + OPEN EYE icon (<Eye />)
  // true  => password visible (type="text") + CLOSED EYE icon (<EyeOff />)
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={isVisible ? "text" : "password"}
        autoComplete={autoComplete}
        required={required}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full min-h-[44px] rounded-lg border border-slate-300 pl-3.5 pr-11 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
      />
      <button
        type="button"
        onClick={() => setIsVisible((prev) => !prev)}
        aria-label={isVisible ? "Hide password" : "Show password"}
        aria-pressed={isVisible}
        title={isVisible ? "Hide password" : "Show password"}
        data-testid={`${id}-toggle`}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-500 hover:text-[#0F2744] cursor-pointer"
      >
        {isVisible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
