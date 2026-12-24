import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Calendar,
  ChartBar,
  Circle,
  Compass,
  Crosshair,
  DollarSign,
  Eraser,
  Flag,
  GitFork,
  Hand,
  Highlighter,
  Layers,
  MessageSquare,
  Milestone,
  Minus,
  MousePointer,
  MoveHorizontal,
  MoveVertical,
  Paintbrush,
  PencilLine,
  Ruler,
  Search,
  Shapes,
  Sparkles,
  Square,
  StickyNote,
  Tag,
  TrendingUp,
  Triangle,
  Type,
} from '@lucide/svelte';
import type { DrawingToolType } from '../types/market';

/** Ikon tunggal per alat gambar, dipakai bilah desktop dan sheet iPhone. */
export function getIconComponent(toolId: DrawingToolType | null) {
  if (!toolId || toolId === 'cursor') return MousePointer;
  if (toolId === 'gesture') return PencilLine;
  if (toolId === 'handpull') return Hand;
  if (toolId === 'eraser') return Eraser;

  switch (toolId) {
    // Lines
    case 'trendline': return TrendingUp;
    case 'ray':
    case 'hray':
    case 'arrow': return ArrowUpRight;
    case 'hline': return Minus;
    case 'extendedline': return MoveHorizontal;
    case 'vline': return MoveVertical;
    case 'crossline': return Crosshair;
    case 'infoline': return TrendingUp;
    case 'trendangle': return Compass;

    // Channels & Pitchforks
    case 'parallelchannel':
    case 'disjointchannel':
    case 'flattopbottom':
    case 'regressionchannel': return MoveHorizontal;
    case 'pitchfork':
    case 'schiffpitchfork':
    case 'modifiedschiffpitchfork':
    case 'insidepitchfork': return GitFork;

    // Fib & Gann
    case 'fibretracement':
    case 'fibextension':
    case 'fibextensiontrend':
    case 'fibchannel':
    case 'fibfan':
    case 'fibspeedfan':
    case 'fibspiral':
    case 'gannfan': return Layers;
    case 'fibtimezones':
    case 'trendfibtime': return Calendar;
    case 'fibcircles':
    case 'fibarcs': return Circle;
    case 'fibwedge': return Triangle;
    case 'gannbox':
    case 'gannsquare': return Square;
    case 'dedekind': return Shapes;
    case 'sonic':
    case 'supersonic': return Activity;
    case 'goldensonic':
    case 'goldensupersonic': return Sparkles;

    // Waves & Harmonics
    case 'elliottimpulse':
    case 'elliottcorrection':
    case 'headshoulders': return Activity;
    case 'xabcd':
    case 'cypher':
    case 'gartley':
    case 'bat':
    case 'butterfly':
    case 'crab':
    case 'shark':
    case 'abcd': return Shapes;

    // Shapes & Brushes
    case 'box':
    case 'rotatedrect': return Square;
    case 'freehand': return Paintbrush;
    case 'highlighter': return Highlighter;
    case 'circle':
    case 'ellipse':
    case 'arc': return Circle;
    case 'triangle': return Triangle;
    case 'polyline':
    case 'path':
    case 'curve': return Activity;

    // Measurement & Volume
    case 'position': return DollarSign;
    case 'datepricerange': return Calendar;
    case 'measure': return Ruler;
    case 'magnifier': return Search;
    case 'anchoredvwap':
    case 'fixedrangevp': return ChartBar;

    // Annotations
    case 'text': return Type;
    case 'callout':
    case 'comment': return MessageSquare;
    case 'note': return StickyNote;
    case 'pricenote':
    case 'pricelabel': return Tag;
    case 'signpost': return Milestone;
    case 'arrowmarkup': return ArrowUp;
    case 'arrowmarkdown': return ArrowDown;
    case 'flagmark': return Flag;
    case 'iconstamp': return Sparkles;

    default: return TrendingUp;
  }
}
