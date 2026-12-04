import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

interface ParkiateLogoProps {
  size?: number;
}

/** Parkiate emblem: violet gradient tile with a map pin carrying a "P". */
export function ParkiateLogo({ size = 72 }: ParkiateLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Parkiate">
      <Defs>
        <LinearGradient id="parkiateTile" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#A855F7" />
          <Stop offset="1" stopColor="#6D28D9" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="64" height="64" rx="18" fill="url(#parkiateTile)" />
      <Path
        d="M32 9c-9.4 0-17 7.3-17 16.4 0 11.8 14 27.7 15.8 29.7a1.7 1.7 0 0 0 2.4 0C35 53.100 49 37.200 49 25.400 49 16.300 41.400 9 32 9z"
        fill="#FFFFFF"
        fillOpacity={0.96}
      />
      <Path
        d="M27.500 33V17.500h6.200a5.400 5.400 0 0 1 0 10.800h-6.200"
        stroke="#6D28D9"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
