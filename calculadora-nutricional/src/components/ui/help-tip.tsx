"use client"

import type { ReactNode } from "react"
import { HelpCircle } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

type HelpTipProps = {
  children: ReactNode
  className?: string
}

export function HelpTip({ children, className }: HelpTipProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Ajuda"
          className={cn(
            "size-6 rounded-full text-muted-foreground hover:text-primary",
            className,
          )}
        >
          <HelpCircle aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Ajuda" className="w-72 p-3 text-sm leading-relaxed">
        {children}
      </PopoverContent>
    </Popover>
  )
}
