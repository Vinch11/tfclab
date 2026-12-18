/** Dev-only, synthetic assessment. Playwright intercepts persistence requests.
 * Replicates the main scrolling region and mobile dock without auth or athlete data. */
import { useState } from "react";
import { AssessmentWizard } from "@/components/functionalAssessment/AssessmentWizard";

export default function FunctionalAssessmentHarness() {
  const [step, setStep] = useState(4);
  return (
    <div className="flex h-svh min-w-0 flex-col">
      <header className="workspace-toolbar flex h-11 shrink-0 items-center border-b px-3 text-sm font-semibold">TFCLab · Bilan fonctionnel</header>
      <main className="ios-scroll flex-1 overflow-x-hidden overflow-y-auto">
        <div className="workspace-content container mx-auto w-full max-w-full py-3 pb-20 md:pb-6">
          <div className="mx-auto min-w-0 w-full max-w-5xl pb-6">
            <AssessmentWizard athlete={{ id: "00000000-0000-4000-8000-000000000001", name: "Athlète de démonstration — nom long" }} initial={null}
              initialDate="2026-12-18" others={[]} step={step} onStep={setStep} onSaved={() => {}} onClose={() => setStep(0)} />
          </div>
        </div>
      </main>
      <div aria-hidden="true" data-testid="fa-mobile-dock" className="workspace-dock fixed bottom-0 left-0 right-0 z-50 border-t bg-card safe-area-inset-bottom md:hidden">
        <div className="grid h-14 grid-cols-5 items-center text-center text-xs text-muted-foreground">
          {["Accueil", "Athlètes", "Tests", "Plans", "Plus"].map((item) => <span key={item}>{item}</span>)}
        </div>
      </div>
    </div>
  );
}
