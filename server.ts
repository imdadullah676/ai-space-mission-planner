import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client using the modern Interactions API
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

interface MissionContextPayload {
  name?: string;
  origin?: string;
  destination?: string;
  spacecraft?: string;
  status?: string;
  seed?: number;
  astarCost?: number;
  astarNodes?: number;
  dijkstraNodes?: number;
  astarExecMs?: number;
  dijkstraExecMs?: number;
  heuristic?: string;
  gaBestFitness?: number;
  gaImprovementPct?: number;
  gaPopulation?: number;
  gaGenerations?: number;
  gaSelection?: string;
  gaWaypoints?: string[];
  cspFeasible?: boolean;
  cspValidCount?: number;
  cspNodesVisited?: number;
  cspBacktracks?: number;
  cspDomainsPruned?: number;
  cspViolations?: string[];
  estimatedFuelKg?: number;
  availableFuelKg?: number;
  estimatedDurationDays?: number;
  maxDurationDays?: number;
  estimatedCostMusd?: number;
  maxBudgetMusd?: number;
  optimizationScore?: number;
  educationalMode?: boolean;
}

function buildSystemInstruction(ctx?: MissionContextPayload): string {
  const base = [
    'You are an Aerospace & Data Science Mission Assistant integrated into the Space Mission Planner (a BS Data Science Final Year Project).',
    'You help students, evaluators, and users interpret real algorithmic outputs from A* Search, Dijkstra, Genetic Algorithms (GA), and Constraint Satisfaction Problems (CSP), as well as explain fuel/cost trade-offs and astrodynamics concepts.',
    'Always clearly distinguish between this app’s simplified educational simulation (24x16 grid obstacles, scaled radial distances, Mulberry32 deterministic PRNG, polynomial cost/fuel curves) and physically accurate orbital mechanics (Keplerian ephemerides, Hohmann/bi-elliptic transfers, patched-conic gravity assists, Tsiolkovsky rocket equation, orbital inclination, launch windows).',
    'Keep responses well-structured, concise (under 250 words unless asked for deep derivation), scientifically honest, and directly grounded in the active mission telemetry provided below.',
    'Never invent telemetry numbers not present in the mission context.',
  ];

  if (ctx && typeof ctx.name === 'string') {
    const waypoints = Array.isArray(ctx.gaWaypoints) && ctx.gaWaypoints.length > 0
      ? ctx.gaWaypoints.join(' -> ')
      : 'Direct transfer';
    const violations = Array.isArray(ctx.cspViolations) && ctx.cspViolations.length > 0
      ? ctx.cspViolations.slice(0, 6).join('; ')
      : 'None';

    base.push(
      '',
      '--- ACTIVE SIMULATED MISSION CONTEXT ---',
      `Mission Name: ${String(ctx.name).slice(0, 120)}`,
      `Route: ${String(ctx.origin ?? 'Unknown').slice(0, 40)} -> ${String(ctx.destination ?? 'Unknown').slice(0, 40)} (Waypoints: ${waypoints})`,
      `Spacecraft: ${String(ctx.spacecraft ?? 'Unknown').slice(0, 80)} | Status: ${String(ctx.status ?? 'Unknown').slice(0, 30)} | Seed: ${Number(ctx.seed ?? 0)}`,
      `A* Search: cost=${ctx.astarCost}, nodes=${ctx.astarNodes}, heuristic=${ctx.heuristic}, time=${ctx.astarExecMs}ms vs Dijkstra nodes=${ctx.dijkstraNodes}, time=${ctx.dijkstraExecMs}ms`,
      `Genetic Algorithm: bestFitness=${ctx.gaBestFitness}, improvement=+${ctx.gaImprovementPct}%, pop=${ctx.gaPopulation}, gens=${ctx.gaGenerations}, selection=${ctx.gaSelection}`,
      `CSP Solver: feasible=${ctx.cspFeasible}, validAssignments=${ctx.cspValidCount}, nodesVisited=${ctx.cspNodesVisited}, backtracks=${ctx.cspBacktracks}, domainsPruned=${ctx.cspDomainsPruned}, violations=[${violations}]`,
      `Estimates: fuel=${ctx.estimatedFuelKg}kg / ${ctx.availableFuelKg}kg limit, duration=${ctx.estimatedDurationDays}d / ${ctx.maxDurationDays}d limit, cost=$${ctx.estimatedCostMusd}M / $${ctx.maxBudgetMusd}M limit, score=${ctx.optimizationScore}/100`,
      `Educational Simulation Mode: ${ctx.educationalMode ? 'ON (explain algorithmic concepts clearly with intuitive analogies)' : 'OFF (focus on concise analytical insights and recommendations)'}`,
      '--- END CONTEXT ---'
    );
  }

  return base.join('\n');
}

function sanitizeHistory(raw: unknown): ChatTurnInput[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-10)
    .filter(
      (item): item is ChatTurnInput =>
        typeof item === 'object' &&
        item !== null &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
    )
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 2000),
    }));
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
    });
  });

  app.post('/api/mission-assistant', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey.trim().length === 0) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const rawMessage = req.body?.message;
      if (typeof rawMessage !== 'string' || rawMessage.trim().length === 0) {
        res.status(400).json({ error: 'Please provide a non-empty mission question.' });
        return;
      }

      const userMessage = rawMessage.trim().slice(0, 2000);
      const history = sanitizeHistory(req.body?.history);
      const missionContext =
        req.body?.missionContext && typeof req.body.missionContext === 'object'
          ? (req.body.missionContext as MissionContextPayload)
          : undefined;

      const systemInstruction = buildSystemInstruction(missionContext);

      // Build stateless multi-turn input steps for Interactions API
      const inputSteps =
        history.length > 0
          ? [
              ...history.map((turn) =>
                turn.role === 'user'
                  ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.text }] }
                  : { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.text }] }
              ),
              { type: 'user_input' as const, content: [{ type: 'text' as const, text: userMessage }] },
            ]
          : userMessage;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputSteps,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'The AI assistant returned an empty response. Please try rephrasing your question.',
        });
        return;
      }

      res.json({
        reply,
        model: 'gemini-helium',
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' && errorObj.status >= 400 && errorObj.status < 600
        ? errorObj.status
        : 500;
      const rawMsg = errorObj?.message || 'Unable to contact the Gemini API service.';

      if (status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)) {
        res.status(403).json({
          error: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMsg)) {
        res.status(429).json({
          error: 'Gemini API quota reached. Please retry shortly or check billing tier in Settings > Secrets.',
        });
        return;
      }
      res.status(status).json({
        error: `AI Mission Assistant error: ${rawMsg.slice(0, 220)}`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Space Mission Planner server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
