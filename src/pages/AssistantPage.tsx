import React, { useMemo, useRef, useState } from 'react';
import { Bot, Loader2, MessageSquare, Plus, Send, User } from 'lucide-react';
import { PageHeader } from '../components/PageHeader.tsx';
import { PlanGateBanner } from '../components/PlanGateBanner.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import { formatDateTime } from '../lib/cmms.ts';
import { formatDatasetSummaryForAI } from '../lib/metrics.ts';
import type { AssistantMessage, Conversation } from '../types/cmms.ts';

const STARTER_PROMPTS = [
  'Which life-support assets have overdue PPM or lapsed NABL calibration?',
  'Summarize open critical breakdowns and current fleet MTBF.',
  'Draft an NABH 6th Edition audit readiness summary for ICU and OT.',
  'Why is SMX-ESU-0340 quarantined and what passes IS/IEC 60601-1?',
];

export function AssistantPage() {
  const {
    assets,
    workOrders,
    pmTasks,
    calibrations,
    safetyTests,
    incidents,
    briefings,
    proposals,
    subscription,
    getIdToken,
  } = useCmms();

  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 'conv-initial',
      name: 'Fleet audit readiness',
      messages: [
        {
          id: 'm-welcome',
          role: 'assistant',
          content:
            'Connected to your live SunMedX biomedical register. Ask about open work orders, overdue PPMs, NABL calibration due dates, IS/IEC 60601-1 safety limits, or NABH HCO 5th & 6th edition evidence.',
          timestamp: new Date().toISOString(),
        },
      ],
      updated_at: new Date().toISOString(),
    },
  ]);

  const [activeId, setActiveId] = useState('conv-initial');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const activeConv = conversations.find((c) => c.id === activeId) || conversations[0];

  const fleetSummary = useMemo(
    () =>
      formatDatasetSummaryForAI({
        assets,
        workOrders,
        pmTasks,
        calibrations,
        safetyTests,
        incidents,
        briefings,
        proposals,
      }),
    [assets, workOrders, pmTasks, calibrations, safetyTests, incidents, briefings, proposals],
  );

  const createNewConversation = () => {
    const id = `conv-${Date.now()}`;
    const conv: Conversation = {
      id,
      name: `Session ${conversations.length + 1}`,
      messages: [
        {
          id: `m-${Date.now()}`,
          role: 'assistant',
          content:
            'New session started with your live biomedical fleet snapshot. What would you like to review?',
          timestamp: new Date().toISOString(),
        },
      ],
      updated_at: new Date().toISOString(),
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveId(id);
    setError('');
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...activeConv.messages, userMsg];
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id
          ? {
              ...c,
              name:
                c.messages.length <= 1 ? text.slice(0, 36) + (text.length > 36 ? '…' : '') : c.name,
              messages: nextMessages,
              updated_at: new Date().toISOString(),
            }
          : c,
      ),
    );
    if (!textOverride) setInput('');
    setSending(true);
    setError('');

    try {
      const token = await getIdToken();
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          fleetSummary,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'Assistant failed to respond.');
      }

      const replyMsg: AssistantMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: json.reply,
        timestamp: new Date().toISOString(),
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? { ...c, messages: [...c.messages, replyMsg], updated_at: new Date().toISOString() }
            : c,
        ),
      );
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach assistant.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Clinical engineering intelligence"
        title="AI assistant"
        description="Ask questions directly against your live hospital asset register, breakdown queue, PPM tasks, NABL certificates, and 60601-1 safety logs."
        actions={
          subscription.hasProFeatures ? (
            <button
              type="button"
              onClick={createNewConversation}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              New session
            </button>
          ) : undefined
        }
      />

      {!subscription.hasProFeatures ? (
        <PlanGateBanner
          feature="Biomedical AI Assistant"
          reason="Upgrade to the Professional or Enterprise tier to query your live fleet register, NABL certificates, and NABH clauses."
        />
      ) : (
      <div className="grid gap-5 lg:grid-cols-12">
        <aside className="flex min-w-0 flex-col gap-2 lg:col-span-3">
          <div className="hidden items-center justify-between px-1 lg:flex">
            <span className="label-micro">Conversations</span>
            <span className="font-mono text-[10px] text-slate-400">{conversations.length}</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-0 lg:overflow-visible lg:rounded-sm lg:border lg:border-[#E2E8F0] lg:bg-white lg:pb-0">
            {conversations.map((conv) => {
              const active = conv.id === activeConv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setActiveId(conv.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-sm border px-3 py-2 text-[12.5px] transition-colors lg:w-full lg:shrink lg:rounded-none lg:border-0 lg:border-b lg:border-[#E2E8F0] lg:text-left lg:last:border-b-0 ${
                    active
                      ? 'border-[#0369A1] bg-[#0369A1] text-white lg:bg-[#F0F9FF] lg:text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-[#0369A1] hover:text-[#0F172A]'
                  }`}
                >
                  <MessageSquare
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? 'text-white lg:text-[#0369A1]' : 'text-slate-400'
                    }`}
                  />
                  <span className="max-w-[160px] truncate lg:max-w-none">{conv.name}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="flex h-[600px] flex-col overflow-hidden rounded-sm border border-[#E2E8F0] bg-white lg:col-span-9">
          <div className="scroll-thin flex-1 space-y-4 overflow-y-auto p-5">
            {activeConv.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-[#0F172A] text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-sm px-4 py-3 text-[13.5px] leading-[1.6] whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0369A1] text-white'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]'
                  }`}
                >
                  {msg.content}
                  <div
                    className={`mt-1.5 font-mono text-[9.5px] uppercase ${
                      msg.role === 'user' ? 'text-sky-200' : 'text-slate-400'
                    }`}
                  >
                    {formatDateTime(msg.timestamp)}
                  </div>
                </div>
                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[#E2E8F0] bg-white text-[#0F172A]">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-[13px] text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#0369A1]" />
                Reading live fleet records…
              </div>
            )}
            <div ref={endRef} />
          </div>

          {activeConv.messages.length <= 1 && (
            <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
              <div className="label-micro mb-2">Suggested queries</div>
              <div className="flex flex-wrap gap-1.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-sm border border-[#E2E8F0] bg-white px-2.5 py-1 text-left text-[12px] text-slate-700 hover:border-[#0369A1] hover:text-[#0369A1]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-[12.5px] text-red-700">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#E2E8F0] bg-white p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about asset status, overdue PPMs, calibration or NABH clauses…"
              disabled={sending}
              className="h-10 flex-1 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13.5px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0369A1] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex h-10 items-center gap-1.5 rounded-sm bg-[#0369A1] px-4 text-[13px] font-medium text-white hover:bg-[#075985] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </form>
        </section>
      </div>
      )}
    </div>
  );
}
