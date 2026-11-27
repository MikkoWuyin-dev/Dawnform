import { useState } from "react";
import { GripVertical, MoreHorizontal, Plus } from "lucide-react";
import { Button, Chip, Dropdown } from "@heroui/react";
import { DEAL_STAGES, formatCurrencyK, toCrmPerson, type Deal, type DealStage } from "../../data/crm";
import { moveDealStage, useCrmState } from "../../lib/crm-store";
import { PersonAvatar } from "../person-avatar";

export function DealsBoard({
  onSelectDeal,
  onCreateDeal,
}: {
  onSelectDeal: (deal: Deal) => void;
  onCreateDeal: (defaultStage?: DealStage) => void;
}) {
  const { deals } = useCrmState();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<DealStage | null>(null);

  const totalValueK = deals.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">Opportunities</h2>
          <p className="text-xs text-muted">
            {deals.length} opportunities · {formatCurrencyK(totalValueK)} · Drag cards or use the stage menu to move.
          </p>
        </div>
        <Button size="sm" variant="primary" onPress={() => onCreateDeal("lead")}>
          <Plus className="h-3.5 w-3.5" />
          Create opportunity
        </Button>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-3">
        {DEAL_STAGES.map((stage) => {
          const stageDeals = deals.filter((d) => d.stage === stage.id);
          const stageTotalK = stageDeals.reduce((sum, d) => sum + d.value, 0);
          const isOver = dragOverStage === stage.id;

          return (
            <div
              key={stage.id}
              data-stage={stage.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverStage !== stage.id) setDragOverStage(stage.id);
              }}
              onDragLeave={() => {
                if (dragOverStage === stage.id) setDragOverStage(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const dealId = e.dataTransfer.getData("text/plain") || draggingId;
                if (dealId) {
                  moveDealStage(dealId, stage.id);
                }
                setDraggingId(null);
                setDragOverStage(null);
              }}
              className={`flex w-72 shrink-0 flex-col gap-2.5 rounded-2xl border p-3 transition-colors ${
                isOver
                  ? "border-accent bg-accent-soft/20"
                  : "border-border bg-surface-secondary/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">{stage.label}</span>
                  <Chip size="sm" variant="soft">
                    {stageDeals.length}
                  </Chip>
                </div>
                <span className="text-xs font-medium text-muted">{formatCurrencyK(stageTotalK)}</span>
              </div>

              <div className="flex flex-1 flex-col gap-2">
                {stageDeals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggingId(deal.id);
                      e.dataTransfer.setData("text/plain", deal.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverStage(null);
                    }}
                    className={`group flex flex-col gap-2.5 rounded-xl border border-border bg-surface p-3 shadow-xs transition-all hover:border-foreground/20 ${
                      draggingId === deal.id ? "opacity-50" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectDeal(deal)}
                        className="flex items-start gap-2 text-left min-w-0 flex-1"
                      >
                        <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted opacity-50 group-hover:opacity-100" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-foreground">{deal.title}</div>
                          <div className="truncate text-xs text-muted">{deal.accountName}</div>
                        </div>
                      </button>

                      <Dropdown.Root>
                        <Dropdown.Trigger
                          aria-label={`Move ${deal.title} stage`}
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-secondary hover:text-foreground"
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </Dropdown.Trigger>
                        <Dropdown.Popover placement="bottom end">
                          <Dropdown.Menu
                            aria-label={`Stage actions for ${deal.title}`}
                            onAction={(key) => moveDealStage(deal.id, String(key) as DealStage)}
                          >
                            {DEAL_STAGES.map((s) => (
                              <Dropdown.Item key={s.id} id={s.id} textValue={`Move to ${s.label}`}>
                                Move to {s.label}
                              </Dropdown.Item>
                            ))}
                          </Dropdown.Menu>
                        </Dropdown.Popover>
                      </Dropdown.Root>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <Chip size="sm" variant="soft">
                        {deal.forecast}
                      </Chip>
                      <span className="text-sm font-semibold text-foreground">
                        {formatCurrencyK(deal.value)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border pt-2 text-xs text-muted">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <PersonAvatar person={toCrmPerson(deal.ownerName)} size="sm" />
                        <span className="truncate">{deal.ownerName}</span>
                      </div>
                      <span className="shrink-0">
                        {deal.probability}% · {deal.closeDate}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onCreateDeal(stage.id)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2 text-xs font-medium text-muted transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
                Create opportunity
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
