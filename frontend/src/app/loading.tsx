import { AxiomLoader } from "@/components/ui/AxiomLoader";

export default function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <AxiomLoader />
    </div>
  );
}
