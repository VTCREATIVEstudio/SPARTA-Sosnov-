import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { requireAdminCapability } from "@/features/admin/require-capability";

import {
  loadHomepageAdminState,
  publishHomepageDraft,
  restoreHomepageVersion,
  saveHomepageDraft,
} from "../homepage-actions";
import { HomepageEditor, type HomepageAdminState } from "@/components/admin/homepage-editor";

export const dynamic = "force-dynamic";

export default async function AdminHomepagePage() {
  await requireAdminCapability("content.manage");

  let state: HomepageAdminState;
  try {
    state = await loadHomepageAdminState();
  } catch {
    state = {
      status: "error",
      message: "Obsah úvodní stránky se nepodařilo načíst. Zkuste to prosím později.",
    };
  }

  return (
    <AdminModuleShell
      activeHref="/admin/homepage"
      description="Upravujte schválené texty a spravujte jednu desktopovou a volitelnou mobilní variantu úvodního hero."
      title="Úvodní stránka"
    >
      <HomepageEditor
        publishAction={publishHomepageDraft}
        restoreAction={restoreHomepageVersion}
        saveAction={saveHomepageDraft}
        state={state}
      />
    </AdminModuleShell>
  );
}
