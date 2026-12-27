import { Receipt, type Fact } from "@/components/shared/receipt";
import { Words } from "@/components/shared/words";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
  facts,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  /** Key numbers, printed beside the title. */
  facts?: Fact[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-10 grid grid-cols-1 items-end gap-x-16 gap-y-7 pt-2 lg:mb-14 lg:pt-6",
        facts && "lg:grid-cols-[minmax(0,1fr)_19rem]",
        className
      )}
    >
      <div>
        <PageTitle>{title}</PageTitle>
        {description && (
          <p className="card-enter mt-4 max-w-xl text-base text-muted-foreground sm:text-lg" style={{ animationDelay: "160ms" }}>
            {description}
          </p>
        )}
        {actions && (
          <div className="card-enter mt-6 flex flex-wrap items-center gap-2" style={{ animationDelay: "240ms" }}>
            {actions}
          </div>
        )}
      </div>
      {facts && <Receipt facts={facts} />}
    </div>
  );
}

/** Every page's title, sliding up word by word. */
export function PageTitle({ children, className }: { children: string; className?: string }) {
  return (
    <h1 className={cn("headline max-w-4xl text-[clamp(2.4rem,4.9vw,4.4rem)]", className)}>
      <Words>{children}</Words>
    </h1>
  );
}
