"use client"

import { useRef } from "react"
import { CopyIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export function CodeBlock({ className, ...props }: React.ComponentProps<"pre">) {
  const pre = useRef<HTMLPreElement>(null)

  async function copy() {
    try {
      await navigator.clipboard.writeText(pre.current?.textContent ?? "")
      toast.success("Code copied")
    } catch {
      toast.error("Could not copy code")
    }
  }

  return (
    <div className="group relative my-4">
      <pre ref={pre} className={cn("my-0", className)} {...props} />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            className="absolute top-2 right-2 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
            aria-label="Copy code"
            onClick={copy}
          >
            <CopyIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Copy code</TooltipContent>
      </Tooltip>
    </div>
  )
}
