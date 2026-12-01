"use client";

import { useState } from "react";
import { Plus, Store } from "lucide-react";
import { displayDate } from "@/lib/billing";
import { useApp } from "@/lib/store";
import type { Currency, Reseller, TxDirection } from "@/lib/types";
import { Money } from "@/components/money";
import { Button, ConfirmDialog, Field, Modal, PageHeader, fieldClass } from "@/components/ui";

type Draft = Omit<Reseller, "id"> & { id?: number };

const emptyDraft = (): Draft => ({
  name: "",
  phone: "",
  username: "",
  server_id: null,
  plan_id: null,
  due_date: "",
  price: 0,
  currency: "BRL",
  value_direction: "entrada",
  value_note: "",
});

export default function ResellersPage() {
  const { resellers, servers, plans, saveReseller, deleteReseller, saving } = useApp();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);

  function choosePlan(planId: string) {
    const plan = plans.find((item) => String(item.id) === planId);
    setDraft((current) =>
      current
        ? {
            ...current,
            plan_id: planId ? Number(planId) : null,
            price: plan ? plan.price : current.price,
            currency: plan ? plan.currency : current.currency,
          }
        : current,
    );
  }

  return (
    <div>
      <PageHeader
        icon={<Store size={18} />}
        title="Revendas"
        subtitle="O valor entra no financeiro quando a revenda é cadastrada. O vencimento pode ficar em branco."
        action={<Button onClick={() => setDraft(emptyDraft())}><Plus size={16} /> Nova revenda</Button>}
      />
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-3 py-3">Nome</th>
              <th>Telefone</th>
              <th>Usuário</th>
              <th>Painel</th>
              <th>Plano</th>
              <th>Vencimento</th>
              <th>Valor</th>
              <th className="px-3">Ações</th>
            </tr>
          </thead>
          <tbody>
            {resellers.map((reseller) => (
              <tr key={reseller.id} className="border-t border-white/5">
                <td className="px-3 py-3 text-white">
                  <div>{reseller.name}</div>
                  {reseller.value_note ? <div className="text-xs text-slate-500">{reseller.value_note}</div> : null}
                </td>
                <td>{reseller.phone || "—"}</td>
                <td>{reseller.username || "—"}</td>
                <td>{servers.find((item) => item.id === reseller.server_id)?.name ?? "—"}</td>
                <td>{plans.find((item) => item.id === reseller.plan_id)?.name ?? "—"}</td>
                <td>{reseller.due_date ? displayDate(reseller.due_date) : "Sem vencimento"}</td>
                <td>
                  {reseller.price > 0 ? (
                    <span>
                      {reseller.value_direction === "saida" ? "Saída " : "Entrada "}
                      <Money amount={reseller.price} from={reseller.currency} />
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-3">
                  <div className="flex gap-2">
                    <Button tone="ghost" onClick={() => setDraft({ ...reseller, due_date: reseller.due_date ?? "" })}>Editar</Button>
                    <Button tone="danger" onClick={() => setRemovingId(reseller.id)}>Excluir</Button>
                  </div>
                </td>
              </tr>
            ))}
            {resellers.length === 0 ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-500">Nenhuma revenda cadastrada.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <Modal open={Boolean(draft)} onClose={() => setDraft(null)} title={draft?.id ? "Editar revenda" : "Nova revenda"} wide>
        {draft ? (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Nome">
              <input className={fieldClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </Field>
            <Field label="Telefone">
              <input className={fieldClass} value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
            </Field>
            <Field label="Usuário">
              <input className={fieldClass} value={draft.username} onChange={(event) => setDraft({ ...draft, username: event.target.value })} />
            </Field>
            <Field label="Painel">
              <select className={fieldClass} value={draft.server_id ?? ""} onChange={(event) => setDraft({ ...draft, server_id: event.target.value ? Number(event.target.value) : null })}>
                <option value="">Nenhum</option>
                {servers.map((server) => <option key={server.id} value={server.id}>{server.name}</option>)}
              </select>
            </Field>
            <Field label="Plano">
              <select className={fieldClass} value={draft.plan_id ?? ""} onChange={(event) => choosePlan(event.target.value)}>
                <option value="">Nenhum</option>
                {plans.filter((plan) => plan.active || plan.id === draft.plan_id).map((plan) => (
                  <option key={plan.id} value={plan.id}>{plan.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Vencimento" hint="Deixe em branco se esta revenda não vence.">
              <input className={fieldClass} type="date" value={draft.due_date ?? ""} onChange={(event) => setDraft({ ...draft, due_date: event.target.value })} />
            </Field>
            <Field label="Valor">
              <input className={fieldClass} type="number" min={0} step="0.01" value={draft.price} onChange={(event) => setDraft({ ...draft, price: Number(event.target.value) })} />
            </Field>
            <Field label="Moeda">
              <select className={fieldClass} value={draft.currency} onChange={(event) => setDraft({ ...draft, currency: event.target.value as Currency })}>
                <option value="BRL">BRL</option>
                <option value="EUR">EUR</option>
              </select>
            </Field>
            <Field label="Tipo do valor">
              <select className={fieldClass} value={draft.value_direction} onChange={(event) => setDraft({ ...draft, value_direction: event.target.value as TxDirection })}>
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
              </select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Do que é esse valor" hint={draft.id ? "A edição não gera outro lançamento." : "Vira a descrição do lançamento no financeiro."}>
                <input className={fieldClass} value={draft.value_note} placeholder="Renovação, compra de créditos..." onChange={(event) => setDraft({ ...draft, value_note: event.target.value })} />
              </Field>
            </div>
            <div className="md:col-span-2 flex justify-end">
              <Button disabled={saving || !draft.name.trim()} onClick={async () => { await saveReseller(draft); setDraft(null); }}>Salvar</Button>
            </div>
          </div>
        ) : null}
      </Modal>
      <ConfirmDialog
        open={removingId !== null}
        title="Excluir revenda"
        message={`${resellers.find((item) => item.id === removingId)?.name ?? "Esta revenda"} sai da lista. O lançamento já feito no financeiro permanece.`}
        busy={saving}
        onClose={() => setRemovingId(null)}
        onConfirm={() => {
          if (removingId !== null) deleteReseller(removingId);
          setRemovingId(null);
        }}
      />
    </div>
  );
}
