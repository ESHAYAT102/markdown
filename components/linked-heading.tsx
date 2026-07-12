import { LinkIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function LinkedHeading({
  level,
  id,
  className,
  children,
  ...props
}: React.ComponentProps<"h1"> & { level: 1 | 2 | 3 | 4 | 5 | 6 }) {
  const Heading = `h${level}` as "h1"

  return (
    <Heading
      id={id}
      className={cn("group flex w-fit items-center gap-1", className)}
      {...props}
    >
      {children}
      {id && (
        <Button
          variant="ghost"
          size="icon-xs"
          className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
          asChild
        >
          <a href={`#${id}`} aria-label="Link to this heading">
            <LinkIcon />
          </a>
        </Button>
      )}
    </Heading>
  )
}
