"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useApp } from "@/components/AppProvider";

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
  // showPassword === false => password hidden (type="password") + crossed-out eye (<EyeOff />)
  // showPassword === true  => password visible (type="text") + open eye (<Eye />)
  const [showPassword, setShowPassword] = useState(false);
  const { ui } = useApp();

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const label = showPassword
    ? ui.authentication.hidePassword
    : ui.authentication.showPassword;

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={showPassword ? "text" : "password"}
        autoComplete={autoComplete}
        required={required}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full min-h-[44px] rounded-lg border border-slate-300 pl-3.5 pr-11 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
      />
      <button
        type="button"
        onClick={togglePasswordVisibility}
        aria-label={label}
        aria-pressed={showPassword}
        title={label}
        data-testid={`${id}-toggle`}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-500 hover:text-[#0F2744] cursor-pointer"
      >
        {showPassword ? (
          <Eye className="h-4 w-4" aria-hidden="true" />
        ) : (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
