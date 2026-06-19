"use client";

import { COLOR_PALETTE, COLOR_TAGS } from "@/lib/color-palette";
import { Button } from "@/components/ui/button";
import type { ColorTag } from "@/types";

interface ColorPickerProps {
  value?: ColorTag;
  onChange: (color: ColorTag | undefined) => void;
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-foreground">Event Color</label>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={!value ? "default" : "outline"}
          size="sm"
          onClick={() => onChange(undefined)}
          className="transition-all duration-200"
        >
          None
        </Button>
        {COLOR_TAGS.map((color) => (
          <Button
            key={color}
            type="button"
            variant={value === color ? "default" : "outline"}
            size="sm"
            onClick={() => onChange(color)}
            className={`transition-all duration-200 ${
              value === color
                ? `${COLOR_PALETTE[color].bg} ${COLOR_PALETTE[color].text} border-2 ${COLOR_PALETTE[color].border}`
                : `${COLOR_PALETTE[color].bg} ${COLOR_PALETTE[color].text} hover:border-2 ${COLOR_PALETTE[color].border}`
            }`}
          >
            {COLOR_PALETTE[color].label}
          </Button>
        ))}
      </div>
    </div>
  );
}
