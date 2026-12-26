import { Receipt, type Fact } from "@/components/shared/receipt";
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
        {description && <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">{description}</p>}
        {actions && <div className="mt-6 flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {facts && <Receipt facts={facts} />}
    </div>
  );
}

/** Every page's title, sliding up into place. */
export function PageTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h1 className={cn("headline line-mask max-w-4xl text-[clamp(2.6rem,5.6vw,5rem)]", className)}>
      <span>{children}</span>
    </h1>
  );
}
