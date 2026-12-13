import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-center"
      toastOptions={{
        classNames: {
          toast:
            "bg-card text-foreground border border-border shadow-lg font-sans text-sm rounded-lg",
          description: "text-muted-foreground text-xs",
        },
      }}
      {...props}
    />
  );
}
