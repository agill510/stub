import { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { C } from './theme';

/**
 * Stub mark: one solid ticket stub, tilted, in a single colour (ink on amber).
 * The side notches and the tear line are cut-outs in the background colour. No letters.
 */
export const TICKET =
  'M58 96 H242 A14 14 0 0 1 256 110 V132 A22 22 0 0 0 256 176 V190 A14 14 0 0 1 242 204 H58 A14 14 0 0 1 44 190 V176 A22 22 0 0 0 44 132 V110 A14 14 0 0 1 58 96 Z';
export const TEAR = [112, 128, 144, 160, 176, 192].map((y) => y - 4);

export function Logo({ size = 108, bare }: { size?: number; bare?: boolean }) {
  const id = `logo${useId().replace(/:/g, '')}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300" accessibilityLabel="Stub logo">
      <Defs>
        <ClipPath id={id}>
          <Rect width={300} height={300} rx={90} />
        </ClipPath>
      </Defs>
      {bare ? null : <Rect width={300} height={300} rx={90} fill={C.accent} />}
      <G clipPath={`url(#${id})`} rotation={-14} origin="150, 150">
        <Path d={TICKET} fill={bare ? C.accent : C.accentInk} />
        {TEAR.map((y) => (
          <Circle key={y} cx={196} cy={y} r={4.5} fill={bare ? C.bg : C.accent} />
        ))}
      </G>
    </Svg>
  );
}
