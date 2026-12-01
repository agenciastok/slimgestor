"use client";

import { useState } from "react";
import { Plus, Receipt } from "lucide-react";
import { displayDate } from "@/lib/billing";
import { useApp } from "@/lib/store";
import type { Bill, BillKind, Currency, TxDirection } from "@/lib/types";
import { Money } from "@/components/money";
import { Badge, Button, ConfirmDialog, Field, Modal, PageHeader, fieldClass } from "@/components/ui";

type Draft = Omit<Bill, "id"> & { id?: number };

const emptyDraft = (): Draft => ({
  name: "",
  kind: "recorrente",
  direction: "saida",
  amount: 0,
  currency: "BRL",
  due_date: "",
  status: "pendente",
  notes: "",
});

export default function BillsPage() {
  const { bills, saveBill, deleteBill, payBill, saving } = useApp();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);

  return (
    <div>
      <PageHeader
        icon={<Receipt size={18} />}
        title="Contas"
        subtitle="Recorrentes voltam a ficar pendentes no mês seguinte. Únicas ficam pagas. O pagamento entra no financeiro."
        action={<Button onClick={() => setDraft(emptyDraft())}><Plus size={16} /> Nova conta</Button>}
      />
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-3 py-3">Conta</th>
              <th>Tipo</th>
              <th>Vencimento</th>
              <th>Valor</th>
              <th>Situação</th>
              <th className="px-3">Ações</th>
            </tr>
          </thead>
          <tbody>
            {bills.map((bill) => (
              <tr key={bill.id} className="border-t border-white/5">
                <td className="px-3 py-3 text-white">
                  <div>{bill.name}</div>
                  {bill.notes ? <div className="text-xs text-slate-500">{bill.notes}</div> : null}
                </td>
                <td>{bill.kind === "recorrente" ? "Recorrente" : "Única"}</td>
                <td>{bill.due_date ? displayDate(bill.due_date) : "Sem data"}</td>
                <td>
                  {bill.direction === "saida" ? "Saída " : "Entrada "}
                  <Money amount={bill.amount} from={bill.currency} />
                </td>
                <td>
                  <Badge tone={bill.status === "pago" ? "green" : "amber"}>{bill.status === "pago" ? "Paga" : "Pendente"}</Badge>
                </td>
                <td className="px-3">
                  <div className="flex flex-wrap gap-2">
                    {bill.status === "pendente" ? (
                      <Button disabled={saving} onClick={() => payBill(bill.id)}>Pagar</Button>
                    ) : null}
                    <Button tone="ghost" onClick={() => setDraft({ ...bill, due_date: bill.due_date ?? "" })}>Editar</Button>
                    <Button tone="danger" onClick={() => setRemovingId(bill.id)}>Excluir</Button>
                  </div>
                </td>
              </tr>
            ))}
            {bills.length === 0 ? (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">Nenhuma conta cadastrada.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <Modal open={Boolean(draft)} onClose={() => setDraft(null)} title={draft?.id ? "Editar conta" : "Nova conta"}>
        {draft ? (
          <div className="grid gap-3">
            <Field label="Nome">
              <input className={fieldClass} value={draft.name} placeholder="Aluguel, internet, salário..." onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Tipo">
                <select className={fieldClass} value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value as BillKind })}>
                  <option value="recorrente">Recorrente</option>
                  <option value="unica">Única</option>
                </select>
              </Field>
              <Field label="Movimento">
                <select className={fieldClass} value={draft.direction} onChange={(event) => setDraft({ ...draft, direction: event.target.value as TxDirection })}>
                  <option value="saida">Saída, a pagar</option>
                  <option value="entrada">Entrada, a receber</option>
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Valor">
                <input className={fieldClass} type="number" min={0} step="0.01" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: Number(event.target.value) })} />
              </Field>
              <Field label="Moeda">
                <select className={fieldClass} value={draft.currency} onChange={(event) => setDraft({ ...draft, currency: event.target.value as Currency })}>
                  <option value="BRL">BRL</option>
                  <option value="EUR">EUR</option>
                </select>
              </Field>
            </div>
            <Field label="Vencimento" hint={draft.kind === "recorrente" ? "Ao pagar, a data avança um mês." : "Uma conta única fica paga depois do lançamento."}>
              <input className={fieldClass} type="date" value={draft.due_date ?? ""} onChange={(event) => setDraft({ ...draft, due_date: event.target.value })} />
            </Field>
            <Field label="Observação">
              <input className={fieldClass} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
            </Field>
            <Button disabled={saving || !draft.name.trim() || draft.amount <= 0} onClick={async () => { await saveBill(draft); setDraft(null); }}>Salvar</Button>
          </div>
        ) : null}
      </Modal>
      <ConfirmDialog
        open={removingId !== null}
        title="Excluir conta"
        message={`${bills.find((item) => item.id === removingId)?.name ?? "Esta conta"} sai da lista. Os pagamentos já lançados continuam no financeiro.`}
        busy={saving}
        onClose={() => setRemovingId(null)}
        onConfirm={() => {
          if (removingId !== null) deleteBill(removingId);
          setRemovingId(null);
        }}
      />
    </div>
  );
}
