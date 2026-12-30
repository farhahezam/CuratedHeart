import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
export function Sheet({
  title,
  children,
  onClose,
  drawer = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  drawer?: boolean;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          aria-describedby={undefined}
          className={drawer ? "drawer" : "modal panel"}
          onCloseAutoFocus={(event) => {
            const target = document.querySelector<HTMLElement>(
              "[data-return-focus]",
            );
            if (target) {
              event.preventDefault();
              target.focus();
              target.removeAttribute("data-return-focus");
            }
          }}
        >
          <Dialog.Title className={drawer ? "sr-only" : "heading"}>
            {title}
          </Dialog.Title>
          <Dialog.Close aria-label="Close" className="close">
            <X />
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
