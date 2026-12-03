import React from 'react';
import { Globe, MessageCircle, Hash } from 'lucide-react';
import { TimeChannel } from '../types';

interface ChannelBadgeProps {
  channel?: TimeChannel;
}

export const ChannelBadge: React.FC<ChannelBadgeProps> = ({ channel = 'web' }) => {
  if (channel === 'line') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold whitespace-nowrap">
        <MessageCircle className="w-3 h-3" />
        LINE OA
      </span>
    );
  }
  if (channel === 'discord') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold whitespace-nowrap">
        <Hash className="w-3 h-3" />
        Discord
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-medium whitespace-nowrap">
      <Globe className="w-3 h-3" />
      Web Portal
    </span>
  );
};
