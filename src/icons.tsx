import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

export function SearchIcon({ size = 22, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round">
      <Circle cx={10.5} cy={10.5} r={6.5} />
      <Line x1={15.5} y1={15.5} x2={21} y2={21} />
    </Svg>
  );
}

export function AddPersonIcon({ size = 26, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Circle cx={9} cy={8} r={4} />
      <Path d="M2 20c0-3.6 3.2-6 7-6s7 2.4 7 6v1H2v-1z" />
      <Rect x={17.5} y={6.5} width={2.4} height={8} rx={1.2} />
      <Rect x={14.7} y={9.3} width={8} height={2.4} rx={1.2} />
    </Svg>
  );
}

export function CalendarIcon({ size = 26, color = '#fff', bg = '#0c0c13' }: { size?: number; color?: string; bg?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Rect x={3} y={5} width={18} height={16} rx={3} />
      <Rect x={7} y={2} width={2.4} height={5} rx={1.2} fill={color} />
      <Rect x={14.6} y={2} width={2.4} height={5} rx={1.2} fill={color} />
      <Rect x={6.5} y={9.5} width={11} height={2} rx={1} fill={bg} />
      <Circle cx={8} cy={15.5} r={1.3} fill={bg} />
      <Circle cx={12} cy={15.5} r={1.3} fill={bg} />
      <Circle cx={16} cy={15.5} r={1.3} fill={bg} />
    </Svg>
  );
}

export function InboxIcon({ size = 26, color = '#6e6e7c' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-4 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
    </Svg>
  );
}

export function GroupsIcon({ size = 26, color = '#6e6e7c' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Circle cx={9} cy={8.5} r={3.2} />
      <Circle cx={16.5} cy={7} r={2.4} />
      <Path d="M2.5 19c0-3.2 2.9-5.2 6.5-5.2s6.5 2 6.5 5.2v.8h-13V19z" />
      <Path d="M16.8 13.4c2.8.3 4.7 2 4.7 4.6v.8h-4.2c.1-2.2-.6-4-2-5.1.5-.2 1-.3 1.5-.3z" />
    </Svg>
  );
}

export function ClockIcon({ size = 11, color = 'rgba(255,255,255,0.85)' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round">
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7 L12 12 L15.5 14" fill="none" />
    </Svg>
  );
}

export function PinIcon({ size = 11, color = 'rgba(255,255,255,0.85)' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11z" />
      <Circle cx={12} cy={10} r={2.6} />
    </Svg>
  );
}
