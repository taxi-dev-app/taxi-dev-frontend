'use client';

import { Plus } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';

interface GlobalCreateButtonProps {
  className?: string;
  onClick?: () => void;
}

export function GlobalCreateButton({ className, onClick }: GlobalCreateButtonProps) {
  const { t } = useTranslation();

  return (
    <Button 
      onClick={onClick}
      className={cn(
        "bg-gradient-to-r from-[#a6ff66] to-[#10b981] hover:from-[#8bf233] hover:to-[#059669] text-slate-900 font-bold shadow-[0_8px_20px_rgba(118,224,38,0.3)] transition-all duration-300 hover:scale-105 hover:shadow-[0_12px_24px_rgba(118,224,38,0.4)] border-0 h-12 rounded-full px-6 gap-2 text-[15px]",
        className
      )}
    >
      <Plus className="h-5 w-5 font-black" strokeWidth={2.5} />
      Add Driver
    </Button>
  );
}
