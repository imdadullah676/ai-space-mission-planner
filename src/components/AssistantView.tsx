import { FormEvent, Fragment, useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, RotateCcw, Send, Sparkles } from 'lucide-react';
import { getBodyById } from '../data/spaceCatalog';
import { MissionRecord } from '../types/mission';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  error?: boolean;
}

interface AssistantViewProps {
  activeMission: MissionRecord;
  missions: MissionRecord[];
  onSelectMission: (mission: MissionRecord) => void;
  educationalMode: boolean;
}

const QUICK_PROMPTS = [
  'Analyze this mission’s fuel, duration, and cost trade-offs.',
  'Why did A* explore fewer nodes than Dijkstra here?',
  'Explain how our simulated route differs from real orbital mechanics.',
  'Suggest improvements to boost the GA optimization score and CSP margin.',
];

/** Safe React JSX inline formatter (bold + inline code, zero dangerouslySetInnerHTML) */
function renderInline(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-slate-100">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code key={i} className="font-mono text-[11px] bg-slate-800/90 text-cyan-300 px-1 py-0.5 rounded">
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={i}>{tok}</Fragment>;
  });
}

function FormattedMessage({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-slate-200">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-display text-xs font-semibold text-cyan-300 pt-1">
              {renderInline(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-display text-sm font-semibold text-slate-100 pt-1.5">
              {renderInline(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="text-cyan-400 shrink-0">•</span>
              <span>{renderInline(line.slice(2))}</span>
            </div>
          );
        }
        const numbered = line.match(/^(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="font-mono text-purple-300 shrink-0">{numbered[1]}.</span>
              <span>{renderInline(numbered[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

export function AssistantView({
  activeMission,
  missions,
  onSelectMission,
  educationalMode,
}: AssistantViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const buildMissionContext = () => ({
    name: activeMission.name,
    origin: getBodyById(activeMission.originId).name,
    destination: getBodyById(activeMission.destinationId).name,
    spacecraft: activeMission.spacecraftName,
    status: activeMission.status,
    seed: activeMission.seed,
    astarCost: activeMission.astar.totalCost,
    astarNodes: activeMission.astar.nodesExplored,
    dijkstraNodes: activeMission.dijkstra.nodesExplored,
    astarExecMs: activeMission.astar.executionTimeMs,
    dijkstraExecMs: activeMission.dijkstra.executionTimeMs,
    heuristic: activeMission.astar.heuristicUsed,
    gaBestFitness: activeMission.ga.bestIndividual.fitness,
    gaImprovementPct: activeMission.ga.improvementPct,
    gaPopulation: activeMission.ga.config.populationSize,
    gaGenerations: activeMission.ga.config.generations,
    gaSelection: activeMission.ga.config.selectionMethod,
    gaWaypoints: activeMission.ga.bestIndividual.genes.waypointIds.map((id) => getBodyById(id).name),
    cspFeasible: activeMission.csp.feasible,
    cspValidCount: activeMission.csp.validAssignments.length,
    cspNodesVisited: activeMission.csp.nodesVisited,
    cspBacktracks: activeMission.csp.backtracks,
    cspDomainsPruned: activeMission.csp.domainsPruned,
    cspViolations: activeMission.csp.violations.map((v) => `${v.constraintName} (${v.severity}): ${v.actualValue}`),
    estimatedFuelKg: activeMission.estimatedFuelKg,
    availableFuelKg: activeMission.availableFuelKg,
    estimatedDurationDays: activeMission.estimatedDurationDays,
    maxDurationDays: activeMission.maxDurationDays,
    estimatedCostMusd: activeMission.estimatedCostMusd,
    maxBudgetMusd: activeMission.maxBudgetMusd,
    optimizationScore: activeMission.optimizationScore,
    educationalMode,
  });

  const sendMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || loading) return;

    setApiError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: prompt,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const priorHistory = messages
      .filter((m) => !m.error)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/mission-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          history: priorHistory,
          missionContext: buildMissionContext(),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as { reply?: string; error?: string };

      if (!response.ok || !data.reply) {
        const errMsg = data.error || `Request failed with status ${response.status}.`;
        setApiError(errMsg);
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: errMsg,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            error: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      const errMsg = 'Unable to reach the mission assistant backend service. Please try again.';
      setApiError(errMsg);
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: errMsg,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const origin = getBodyById(activeMission.originId);
  const dest = getBodyById(activeMission.destinationId);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left: Active Mission Context Panel */}
      <aside className="xl:col-span-4 space-y-4">
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              Grounded Mission Context
            </h2>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-400">Analyze Mission</span>
            <select
              value={activeMission.id}
              onChange={(e) => {
                const found = missions.find((m) => m.id === e.target.value);
                if (found) onSelectMission(found);
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 outline-none focus:border-cyan-500"
            >
              {missions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.status})
                </option>
              ))}
            </select>
          </label>

          <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Route</span>
              <span className="text-slate-100 font-medium">{origin.name} → {dest.name}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Spacecraft</span>
              <span className="text-slate-200">{activeMission.spacecraftName}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">A* vs Dijkstra Nodes</span>
              <span className="font-mono tabular-nums text-cyan-300">
                {activeMission.astar.nodesExplored} / {activeMission.dijkstra.nodesExplored}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">GA Best Fitness</span>
              <span className="font-mono tabular-nums text-purple-300">
                {activeMission.ga.bestIndividual.fitness} (+{activeMission.ga.improvementPct}%)
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">CSP Feasibility</span>
              <span className={activeMission.csp.feasible ? 'text-emerald-400 font-medium' : 'text-rose-400 font-medium'}>
                {activeMission.csp.feasible ? 'Feasible' : 'Infeasible'} ({activeMission.csp.validAssignments.length} valid)
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Est. Fuel / Cost</span>
              <span className="font-mono tabular-nums text-slate-200">
                {activeMission.estimatedFuelKg.toLocaleString()} kg · ${activeMission.estimatedCostMusd}M
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Every question includes the computed telemetry above so the assistant answers using real A*, GA, and CSP figures instead of generic advice.
          </p>
        </div>

        {/* Viva & Analysis Starter Prompts */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-2.5">
          <div className="font-display text-xs font-semibold text-slate-200">
            Suggested Analysis Prompts
          </div>
          <div className="space-y-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => void sendMessage(q)}
                className="w-full text-left rounded-lg border border-slate-800 bg-[#080d1a] px-3 py-2 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right: Chat Panel */}
      <section className="xl:col-span-8 rounded-xl border border-slate-800/90 bg-[#0b1224] flex flex-col h-[640px]">
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              AI Mission Assistant
            </h2>
            <p className="text-[11px] text-slate-400">
              Powered by Gemini API · Mode: {educationalMode ? 'Educational Explanations' : 'Technical Briefing'}
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setApiError(null);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/60 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Clear Chat
            </button>
          )}
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <div className="w-11 h-11 rounded-xl border border-purple-500/35 bg-purple-500/12 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-purple-300" />
              </div>
              <div className="font-display text-base font-semibold text-slate-100">
                Ask About {activeMission.name}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Analyze A* vs. Dijkstra efficiency, interpret Genetic Algorithm convergence, troubleshoot CSP constraint conflicts, or compare simulated routes with real orbital mechanics.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 border ${
                    msg.role === 'user'
                      ? 'bg-cyan-500/15 border-cyan-500/35 text-slate-100'
                      : msg.error
                      ? 'bg-rose-950/35 border-rose-500/40 text-rose-200'
                      : 'bg-[#080d1a] border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 mb-1 text-[10px] text-slate-400">
                    <span className="font-medium text-slate-300">
                      {msg.role === 'user' ? 'You' : msg.error ? 'Assistant Error' : 'AI Mission Assistant'}
                    </span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  </div>
                  {msg.error ? (
                    <div className="flex items-start gap-2 text-xs text-rose-200">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                      <span>{msg.text}</span>
                    </div>
                  ) : (
                    <FormattedMessage text={msg.text} />
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl px-4 py-3 border border-slate-800 bg-[#080d1a] flex items-center gap-2 text-xs text-slate-300">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                Analyzing active mission telemetry...
              </div>
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-800/80 shrink-0 space-y-2">
          {apiError && (
            <div className="text-[11px] text-rose-400 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}
          <div className="flex gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              maxLength={2000}
              placeholder={`Ask about ${activeMission.name} fuel, cost, A*, GA, or CSP...`}
              className="flex-1 rounded-lg border border-slate-700 bg-[#080d1a] px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Ask AI
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
