import { Loader2, Trash2 } from "lucide-react";
import { RefreshButton } from "@/components/common/RefreshButton";
import { useSubscriptionsPage } from "@/hooks/useSubscriptionsPage";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClientPagination } from "@/hooks/useClientPagination";

function JsonPanel({ title, value }: { title: string; value: string }) {
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      <pre className="max-h-[360px] overflow-auto rounded-lg bg-muted p-3 text-xs">{value || "No data"}</pre>
    </section>
  );
}

export function SubscriptionsPageContent() {
  const page = useSubscriptionsPage();
  const subscriptionPagination = useClientPagination(page.subscriptions);

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="mx-auto max-w-7xl space-y-6 px-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold">SAAS Subscriptions API UI</h1>
            <p className="mt-1 text-muted-foreground">All subscription endpoints integrated on one screen</p>
          </div>
          <RefreshButton onRefresh={page.loadAllSubscriptions} loading={page.loading} label="Refresh List" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="text-lg font-semibold">POST /saasSubscriptions/add</h2>
            <div className="grid gap-3 md:grid-cols-3">
              <input value={page.addForm.owner_user_id} onChange={(event) => page.setAddForm((previous) => ({ ...previous, owner_user_id: event.target.value }))} placeholder="owner_user_id" className="rounded-md border px-3 py-2" />
              <input value={page.addForm.plan_id} onChange={(event) => page.setAddForm((previous) => ({ ...previous, plan_id: event.target.value }))} placeholder="plan_id" className="rounded-md border px-3 py-2" />
              <select value={page.addForm.billing_cycle} onChange={(event) => page.setAddForm((previous) => ({ ...previous, billing_cycle: event.target.value as "monthly" | "yearly" }))} className="rounded-md border px-3 py-2">
                <option value="monthly">monthly</option>
                <option value="yearly">yearly</option>
              </select>
            </div>
            <button type="button" onClick={() => void page.handleAdd()} disabled={page.actionLoading} className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">
              {page.actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add Subscription"}
            </button>
          </section>

          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="text-lg font-semibold">Lookup & Update</h2>
            <div className="grid gap-3 md:grid-cols-2">
              <input value={page.idInput} onChange={(event) => page.setIdInput(event.target.value)} placeholder="subscription id" className="rounded-md border px-3 py-2" />
              <button type="button" onClick={() => void page.handleGetById()} className="rounded-lg border px-4 py-2 text-sm">Get By Id</button>
              <input value={page.updateForm.id} onChange={(event) => page.setUpdateForm((previous) => ({ ...previous, id: event.target.value }))} placeholder="id" className="rounded-md border px-3 py-2" />
              <input value={page.updateForm.owner_user_id} onChange={(event) => page.setUpdateForm((previous) => ({ ...previous, owner_user_id: event.target.value }))} placeholder="owner_user_id" className="rounded-md border px-3 py-2" />
              <input value={page.updateForm.plan_id} onChange={(event) => page.setUpdateForm((previous) => ({ ...previous, plan_id: event.target.value }))} placeholder="plan_id" className="rounded-md border px-3 py-2" />
              <select value={page.updateForm.billing_cycle} onChange={(event) => page.setUpdateForm((previous) => ({ ...previous, billing_cycle: event.target.value as "monthly" | "yearly" }))} className="rounded-md border px-3 py-2">
                <option value="monthly">monthly</option>
                <option value="yearly">yearly</option>
              </select>
            </div>
            <button type="button" onClick={() => void page.handleUpdate()} className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">Update Subscription</button>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="text-lg font-semibold">Filters</h2>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => void page.handleGetActive()} className="rounded-lg border px-4 py-2 text-sm">Get Active</button>
              <input value={page.clinicIdInput} onChange={(event) => page.setClinicIdInput(event.target.value)} placeholder="clinic_id" className="rounded-md border px-3 py-2" />
              <button type="button" onClick={() => void page.handleGetByClinic()} className="rounded-lg border px-4 py-2 text-sm">Get By Clinic</button>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="text-lg font-semibold">GET /saasSubscriptions/ (All) + DELETE</h2>
            <div className="space-y-2">
              {page.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : subscriptionPagination.paginatedItems.map((item) => (
                <div key={item.id || item.subscription_id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <div className="font-medium">{item.plan_name || "Plan"}</div>
                    <div className="text-xs text-muted-foreground">ID: {item.id || item.subscription_id}</div>
                  </div>
                  <button type="button" onClick={() => void page.handleDelete(item.id || item.subscription_id)} className="rounded-md border p-2">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <ListPagination
              className="px-0 pb-0"
              currentPage={subscriptionPagination.currentPage}
              itemLabel="subscriptions"
              onPageChange={subscriptionPagination.setCurrentPage}
              onPageSizeChange={subscriptionPagination.setPageSize}
              pageSize={subscriptionPagination.pageSize}
              totalItems={page.subscriptions.length}
            />
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <JsonPanel title="All Subscriptions" value={page.prettyList} />
          <JsonPanel title="Selected Subscription" value={page.prettyById} />
          <JsonPanel title="Active Subscriptions" value={page.prettyActive} />
          <JsonPanel title="Clinic Subscriptions" value={page.prettyClinic} />
        </div>
      </div>
    </div>
  );
}
