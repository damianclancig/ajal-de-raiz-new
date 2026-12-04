'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';

interface SearchableComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  suggestedOptions?: string[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  allowCustomValue?: boolean;
  className?: string;
  id?: string;
}

const normalizeSearch = (str: string) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export function SearchableCombobox({
  value,
  onChange,
  options,
  suggestedOptions = [],
  placeholder = 'Seleccionar...',
  searchPlaceholder = 'Escribir para filtrar...',
  emptyText = 'Sin resultados',
  disabled = false,
  allowCustomValue = false,
  className,
  id,
}: SearchableComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = normalizeSearch(search.trim());
    const suggestedSet = new Set(suggestedOptions);
    const ordered = [
      ...suggestedOptions.filter((s) => options.includes(s) || s.length > 0),
      ...options.filter((o) => !suggestedSet.has(o)),
    ];
    const deduped = Array.from(new Set(ordered));
    if (!q) return deduped;
    return deduped.filter((opt) => normalizeSearch(opt).includes(q));
  }, [options, suggestedOptions, search]);

  const exactMatchExists = useMemo(() => {
    const q = normalizeSearch(search.trim());
    if (!q) return true;
    return options.some((opt) => normalizeSearch(opt) === q);
  }, [options, search]);

  const handleSelect = (selected: string) => {
    onChange(selected);
    setOpen(false);
    setSearch('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            'w-full justify-between font-normal min-h-[40px]',
            !value && 'text-muted-foreground',
            className
          )}
        >
          <span className="truncate">{value || placeholder}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] min-w-[240px] p-0"
        align="start"
      >
        <div className="flex items-center border-b px-3 py-2">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-8 border-0 p-0 shadow-none focus-visible:ring-0"
            autoFocus
          />
        </div>
        <ScrollArea className="max-h-60 overflow-y-auto">
          <div className="p-1">
            {suggestedOptions.length > 0 && !search.trim() && (
              <div className="px-2 py-1 text-[11px] font-medium text-primary">
                Sugeridas según Código Postal
              </div>
            )}
            {filtered.length === 0 && (!allowCustomValue || !search.trim()) && (
              <div className="py-4 text-center text-sm text-muted-foreground">{emptyText}</div>
            )}
            {filtered.map((opt) => {
              const isSelected = value === opt;
              const isSuggested = suggestedOptions.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelect(opt)}
                  className={cn(
                    'flex w-full items-center rounded-sm px-2 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground',
                    isSelected && 'bg-accent/70 font-medium',
                    isSuggested && !search.trim() && 'text-primary font-medium'
                  )}
                >
                  <Check
                    className={cn('mr-2 h-4 w-4 shrink-0', isSelected ? 'opacity-100' : 'opacity-0')}
                  />
                  <span className="truncate">{opt}</span>
                </button>
              );
            })}
            {allowCustomValue && search.trim() && !exactMatchExists && (
              <button
                type="button"
                onClick={() => handleSelect(search.trim())}
                className="mt-1 flex w-full items-center rounded-sm border-t px-2 py-2 text-left text-sm text-primary hover:bg-accent"
              >
                Usar &ldquo;{search.trim()}&rdquo;
              </button>
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
