"use client";

import { cloneElement, isValidElement } from "react";

export default function IconWithEffect({ icon, variant = "default", status = "neutral", size = "md" }) {
  // Size configurations
  const sizes = {
    sm: "w-10 h-10 text-xl",
    md: "w-12 h-12 text-2xl",
    lg: "w-14 h-14 text-3xl",
  };

  // Dynamic color schemes based on variant
  const colorSchemes = {
    default: {
      base: "bg-zinc-50",
      border: "border-zinc-200",
      glow: "group-hover:shadow-zinc-300/50",
      shimmer: "from-zinc-200/0 via-zinc-200/40 to-zinc-200/0",
      glass: "bg-gradient-to-br from-white/80 to-zinc-100/60",
    },
    blue: {
      base: "bg-blue-50",
      border: "border-blue-200",
      glow: "group-hover:shadow-blue-400/40",
      shimmer: "from-blue-200/0 via-blue-300/50 to-blue-200/0",
      glass: "bg-gradient-to-br from-blue-100/70 to-blue-200/50",
    },
    green: {
      base: "bg-green-50",
      border: "border-green-200",
      glow: "group-hover:shadow-green-400/40",
      shimmer: "from-green-200/0 via-green-300/50 to-green-200/0",
      glass: "bg-gradient-to-br from-green-100/70 to-green-200/50",
    },
    emerald: {
      base: "bg-emerald-50",
      border: "border-emerald-200",
      glow: "group-hover:shadow-emerald-400/40",
      shimmer: "from-emerald-200/0 via-emerald-300/50 to-emerald-200/0",
      glass: "bg-gradient-to-br from-emerald-100/70 to-emerald-200/50",
    },
    purple: {
      base: "bg-purple-50",
      border: "border-purple-200",
      glow: "group-hover:shadow-purple-400/40",
      shimmer: "from-purple-200/0 via-purple-300/50 to-purple-200/0",
      glass: "bg-gradient-to-br from-purple-100/70 to-purple-200/50",
    },
    orange: {
      base: "bg-orange-50",
      border: "border-orange-200",
      glow: "group-hover:shadow-orange-400/40",
      shimmer: "from-orange-200/0 via-orange-300/50 to-orange-200/0",
      glass: "bg-gradient-to-br from-orange-100/70 to-orange-200/50",
    },
    rose: {
      base: "bg-rose-50",
      border: "border-rose-200",
      glow: "group-hover:shadow-rose-400/40",
      shimmer: "from-rose-200/0 via-rose-300/50 to-rose-200/0",
      glass: "bg-gradient-to-br from-rose-100/70 to-rose-200/50",
    },
  };

  // Status-based effects (can override colors based on data status)
  const statusEffects = {
    success: "ring-2 ring-green-400/30 group-hover:ring-green-400/50",
    warning: "ring-2 ring-yellow-400/30 group-hover:ring-yellow-400/50",
    error: "ring-2 ring-red-400/30 group-hover:ring-red-400/50",
    neutral: "",
  };

  const scheme = colorSchemes[variant];

  const renderIcon = () => {
    if (!icon) {
      return null;
    }

    if (isValidElement(icon)) {
      return cloneElement(icon, {
        className: `${icon.props.className || ""} w-6 h-6 text-zinc-700`.trim(),
      });
    }

    if (typeof icon === "function") {
      const IconComponent = icon;
      return <IconComponent className="w-6 h-6 text-zinc-700" />;
    }

    return null;
  };

  const iconElement = renderIcon();

  return (
    <div className="relative">
      {/* Icon Container with Oily/Glassy Effect */}
      <div
        className={`
          ${sizes[size]}
          ${scheme.base}
          ${scheme.border}
          ${scheme.glow}
          ${statusEffects[status]}
          relative
          rounded-xl
          border
          flex items-center justify-center
          transition-all duration-500 ease-out
          group-hover:scale-110
          group-hover:rotate-6
          group-hover:shadow-lg
          overflow-hidden
          backdrop-blur-sm
        `}
      >
        {/* Glassy Background Layer - appears on hover */}
        <div
          className={`
            absolute inset-0 
            ${scheme.glass}
            opacity-0 group-hover:opacity-100
            transition-opacity duration-500
            backdrop-blur-md
          `}
        />

        {/* Oily Shimmer Effect - animated gradient wave */}
        <div
          className={`
            absolute inset-0
            bg-gradient-to-r ${scheme.shimmer}
            opacity-0 group-hover:opacity-100
            -translate-x-full group-hover:translate-x-full
            transition-all duration-1000 ease-in-out
            group-hover:animate-shimmer
          `}
          style={{
            animation: "shimmer 2s ease-in-out infinite",
          }}
        />

        {/* Secondary Shimmer for Oily Effect */}
        <div
          className={`
            absolute inset-0
            bg-gradient-to-l ${scheme.shimmer}
            opacity-0 group-hover:opacity-70
            translate-x-full group-hover:-translate-x-full
            transition-all duration-1200 ease-in-out delay-100
          `}
        />

        {/* Floating Animation Container */}
        {iconElement && (
          <div
            className="
              relative z-10
              transition-transform duration-300
              group-hover:scale-110
              group-hover:animate-float
            "
          >
            {iconElement}
          </div>
        )}

        {/* Subtle Inner Glow */}
        <div
          className="
            absolute inset-0
            rounded-xl
            bg-gradient-to-br from-white/20 to-transparent
            opacity-0 group-hover:opacity-100
            transition-opacity duration-500
          "
        />
      </div>

      {/* Outer Glow Ring Effect */}
      <div
        className={`
          absolute inset-0
          rounded-xl
          ${scheme.glow}
          opacity-0 group-hover:opacity-100
          blur-md
          transition-all duration-500
          -z-10
        `}
      />
    </div>
  );
}

