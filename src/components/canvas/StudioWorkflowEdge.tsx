import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  Position,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import type { EdgeVisualSpec } from '../../engine/edgeStyles';

export interface StudioFlowEdgeData extends Record<string, unknown> {
  spec: EdgeVisualSpec;
  labelText?: string;
}

export type StudioFlowEdge = Edge<StudioFlowEdgeData, 'studioEdge'>;

function incomingAngleForHandle(position: Position): number {
  switch (position) {
    case Position.Left:
      return 0;
    case Position.Right:
      return 180;
    case Position.Top:
      return 90;
    case Position.Bottom:
      return -90;
    default:
      return 0;
  }
}

function sourceOffsetForHandle(position: Position, distance: number): { dx: number; dy: number } {
  switch (position) {
    case Position.Right:
      return { dx: distance, dy: 0 };
    case Position.Left:
      return { dx: -distance, dy: 0 };
    case Position.Bottom:
      return { dx: 0, dy: distance };
    case Position.Top:
      return { dx: 0, dy: -distance };
    default:
      return { dx: distance, dy: 0 };
  }
}

function EndpointShape({
  endpoint,
  stroke,
  scale = 1,
}: {
  endpoint: EdgeVisualSpec['endpoint'];
  stroke: string;
  scale?: number;
}) {
  if (endpoint === 'none') return null;

  return (
    <g transform={scale !== 1 ? `scale(${scale})` : undefined}>
      {endpoint === 'arrow' && (
        <path
          d="M -10.5 -4.6 L 0 0 L -10.5 4.6 L -8 0 Z"
          fill={stroke}
          stroke="#0B0D11"
          strokeWidth={0.8}
          strokeLinejoin="round"
        />
      )}

      {endpoint === 'dot' && (
        <circle
          cx={-4.2}
          cy={0}
          r={3.9}
          fill={stroke}
          stroke="#0B0D11"
          strokeWidth={1.5}
        />
      )}

      {endpoint === 'diamond' && (
        <path
          d="M -5.4 -5.1 L 0 0 L -5.4 5.1 L -10.8 0 Z"
          fill={stroke}
          stroke="#0B0D11"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
      )}

      {endpoint === 'ring' && (
        <circle
          cx={-4.6}
          cy={0}
          r={4.1}
          fill="#0B0D11"
          stroke={stroke}
          strokeWidth={2.2}
        />
      )}

      {endpoint === 'bar' && (
        <g>
          <line
            x1={-2.5}
            y1={-6.4}
            x2={-2.5}
            y2={6.4}
            stroke="#0B0D11"
            strokeWidth={4.2}
            strokeLinecap="round"
          />
          <line
            x1={-2.5}
            y1={-6}
            x2={-2.5}
            y2={6}
            stroke={stroke}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
}

export const StudioWorkflowEdge = memo(function StudioWorkflowEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
}: EdgeProps<StudioFlowEdge>) {
  const spec = data?.spec;
  if (!spec) return null;

  let edgePath = '';
  let labelX = 0;
  let labelY = 0;

  if (spec.pathStyle === 'bezier') {
    [edgePath, labelX, labelY] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      curvature: 0.28,
    });
  } else if (spec.pathStyle === 'straight') {
    [edgePath, labelX, labelY] = getStraightPath({
      sourceX,
      sourceY,
      targetX,
      targetY,
    });
  } else {
    [edgePath, labelX, labelY] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 12,
    });
  }

  const stroke = selected ? spec.selectedColor : spec.color;
  const strokeWidth = selected ? spec.strokeWidth + 0.7 : spec.strokeWidth;
  const opacity = selected ? 1 : spec.opacity;

  const angleDeg =
    spec.pathStyle === 'straight'
      ? Math.atan2(targetY - sourceY, targetX - sourceX) * (180 / Math.PI)
      : incomingAngleForHandle(targetPosition);

  const srcOffset = sourceOffsetForHandle(sourcePosition, 8);

  return (
    <g
      data-edge-role={spec.role}
      data-edge-endpoint={spec.endpoint}
      data-edge-path-style={spec.pathStyle}
    >
      {/* Subtle selection highlight glow underneath */}
      {selected && (
        <path
          d={edgePath}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth + 4}
          strokeOpacity={0.2}
          strokeLinecap="round"
          pointerEvents="none"
        />
      )}

      <BaseEdge
        id={id}
        path={edgePath}
        interactionWidth={22}
        style={{
          stroke,
          strokeWidth,
          strokeDasharray: spec.strokeDasharray,
          strokeLinecap: spec.strokeLinecap,
          opacity,
        }}
      />

      {/* Optional source anchor dot for asset/reference connectors */}
      {spec.sourceCap === 'dot' && (
        <circle
          cx={sourceX + srcOffset.dx}
          cy={sourceY + srcOffset.dy}
          r={2.8}
          fill={stroke}
          stroke="#0B0D11"
          strokeWidth={1.2}
          pointerEvents="none"
        />
      )}

      {/* Functional endpoint indicator positioned cleanly outside the 5px handle radius */}
      {spec.endpoint !== 'none' && (
        <g
          transform={`translate(${targetX}, ${targetY}) rotate(${angleDeg}) translate(-6, 0)`}
          pointerEvents="none"
        >
          <EndpointShape endpoint={spec.endpoint} stroke={stroke} />
        </g>
      )}

      {data?.labelText && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'none',
            }}
            className="rounded-md border border-white/[0.08] bg-[#12151C]/92 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 shadow-sm backdrop-blur"
          >
            {data.labelText}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
});

/** Mini SVG swatch matching the exact stroke + endpoint of each functional connector role */
export function ConnectorLegendSwatch({ spec }: { spec: EdgeVisualSpec }) {
  const lineEnd = spec.endpoint === 'none' ? 30 : 25;
  return (
    <svg
      width="32"
      height="14"
      viewBox="0 0 32 14"
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <line
        x1={2}
        y1={7}
        x2={lineEnd}
        y2={7}
        stroke={spec.color}
        strokeWidth={1.8}
        strokeDasharray={spec.strokeDasharray}
        strokeLinecap={spec.strokeLinecap}
      />
      {spec.sourceCap === 'dot' && (
        <circle cx={3} cy={7} r={2} fill={spec.color} />
      )}
      {spec.endpoint !== 'none' && (
        <g transform="translate(30, 7)">
          <EndpointShape endpoint={spec.endpoint} stroke={spec.color} scale={0.78} />
        </g>
      )}
    </svg>
  );
}
