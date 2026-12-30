'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  COMBO_SLOT_TYPES,
  type ComboOfferRow,
  type ComboSlotDefinition,
} from '@alcamist/shared';
import { createComboOfferAction, updateComboOfferAction } from '@/app/actions';
import { ConfirmActionForm } from '@/components/ConfirmActionForm';

function slotToTypeValue(slot: ComboSlotDefinition): string {
  return `${slot.category}:${slot.packQuantity ?? 1}`;
}

export function ComboEditorForm({
  combo,
  submitLabel = 'Save Changes',
}: {
  combo?: ComboOfferRow;
  submitLabel?: string;
}) {
  const [slots, setSlots] = useState<ComboSlotDefinition[]>(() =>
    combo?.slots?.length
      ? combo.slots
      : [
          {
            id: `slot-${Date.now()}-1`,
            label: 'Choose Your Roll-On (60g)',
            category: 'roll-on',
            packQuantity: 1,
          },
        ],
  );

  const addSlot = () => {
    if (slots.length >= 8) return;
    setSlots((prev) => [
      ...prev,
      {
        id: `slot-${Date.now()}-${prev.length + 1}`,
        label: 'Choose Your Roll-On (60g)',
        category: 'roll-on',
        packQuantity: 1,
      },
    ]);
  };

  const updateSlotType = (idx: number, typeValue: string) => {
    const preset = COMBO_SLOT_TYPES.find((t) => t.value === typeValue);
    if (!preset) return;
    setSlots((prev) =>
      prev.map((slot, i) =>
        i === idx
          ? {
              ...slot,
              category: preset.category,
              packQuantity: preset.packQuantity,
              label: preset.defaultSlotLabel,
            }
          : slot,
      ),
    );
  };

  const updateSlotLabel = (idx: number, label: string) => {
    setSlots((prev) => prev.map((slot, i) => (i === idx ? { ...slot, label } : slot)));
  };

  const removeSlot = (idx: number) => {
    if (slots.length <= 1) return;
    setSlots((prev) => prev.filter((_, i) => i !== idx));
  };

  const isEdit = Boolean(combo);

  return (
    <ConfirmActionForm
      action={isEdit ? updateComboOfferAction : createComboOfferAction}
      confirmTitle={isEdit ? `Save Changes to "${combo!.title}"?` : 'Add New Combo Offer?'}
      confirmDescription="Customers will see this combo and price immediately on the Offers page."
      confirmButtonLabel={isEdit ? 'Confirm & Save Changes' : 'Confirm & Add Combo'}
      className="space-y-4"
    >
      {combo && <input type="hidden" name="comboId" value={combo.id} />}
      <input type="hidden" name="slotsJson" value={JSON.stringify(slots)} />

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs">
          <span className="font-semibold text-espresso">Combo Name *</span>
          <input
            type="text"
            name="title"
            required
            defaultValue={combo?.title ?? ''}
            placeholder="e.g. Diwali Family Trio"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base"
          />
        </label>

        <label className="text-xs">
          <span className="font-semibold text-espresso">Combo Price (₹) *</span>
          <input
            type="number"
            name="comboPriceRupees"
            inputMode="numeric"
            required
            min={1}
            defaultValue={combo ? Math.round(Number(combo.combo_price_paise) / 100) : 499}
            placeholder="e.g. 599"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base"
          />
        </label>

        <label className="text-xs sm:col-span-2">
          <span className="font-semibold text-espresso">Short Description</span>
          <input
            type="text"
            name="subtitle"
            defaultValue={combo?.subtitle ?? ''}
            placeholder="e.g. Any 1 Roll-On + Any 1 Single Deo Bar + 1 Spray Deo"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base"
          />
        </label>

        <label className="text-xs">
          <span className="font-semibold text-espresso">Tag Badge (optional)</span>
          <input
            type="text"
            name="badgeText"
            defaultValue={combo?.badge_text ?? ''}
            placeholder="e.g. Best Value or Most Popular"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base"
          />
        </label>

        <label className="text-xs">
          <span className="font-semibold text-espresso">Order Position</span>
          <input
            type="number"
            name="sortOrder"
            inputMode="numeric"
            min={0}
            defaultValue={combo?.sort_order ?? 1}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base"
          />
        </label>
      </div>

      {/* Simple visual dropdown builder for what is inside the combo */}
      <div className="rounded-xl border border-border-warm bg-cream/40 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-espresso">What is included in this combo?</p>
            <p className="text-[11px] text-espresso/65">
              Each row below becomes one choice the customer picks on the Offers page.
            </p>
          </div>
          <button
            type="button"
            onClick={addSlot}
            disabled={slots.length >= 8}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-espresso bg-white px-3 py-1.5 text-xs font-semibold text-espresso hover:bg-espresso hover:text-cream disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Item
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          {slots.map((slot, idx) => (
            <div
              key={slot.id}
              className="grid gap-2 rounded-xl border border-border-warm bg-white p-2.5 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-6">
                <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-espresso/55">
                  Item {idx + 1} Type
                </label>
                <select
                  value={slotToTypeValue(slot)}
                  onChange={(e) => updateSlotType(idx, e.target.value)}
                  className="mt-0.5 min-h-[42px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                >
                  {COMBO_SLOT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-espresso/55">
                  Label Shown to Customer
                </label>
                <input
                  type="text"
                  value={slot.label}
                  onChange={(e) => updateSlotLabel(idx, e.target.value)}
                  placeholder="e.g. 1st Roll-On"
                  className="mt-0.5 min-h-[42px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                />
              </div>

              <div className="flex justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() => removeSlot(idx)}
                  disabled={slots.length <= 1}
                  aria-label={`Remove item ${idx + 1}`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-espresso/50 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-semibold text-espresso">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={combo ? combo.is_active : true}
          className="h-4 w-4"
        />
        Active (show this combo on the Offers page)
      </label>

      <button
        type="submit"
        className="min-h-[44px] rounded-full bg-espresso px-5 py-2.5 text-sm font-semibold text-cream hover:bg-terracotta"
      >
        {submitLabel}
      </button>
    </ConfirmActionForm>
  );
}
