import * as React from 'react';
import { cn } from '@/lib/utils';

export type M3ShapeId = 'scallop-12' | 'cookie-7' | 'cookie-4' | 'clover-4' | 'soft-burst' | 'arch';

export interface M3ShapeMeta {
  id: M3ShapeId;
  name: string;
  labelZh: string;
  description: string;
  path: string;
}

export const M3_SHAPE_PATHS: Record<M3ShapeId, string> = {
  'scallop-12':
    'M 97 50 C 97 54.1, 88.16 56.74, 87.28 59.99 C 86.41 63.24, 92.75 69.95, 90.7 73.5 C 88.65 77.05, 79.68 74.91, 77.29 77.29 C 74.91 79.68, 77.05 88.65, 73.5 90.7 C 69.95 92.75, 63.24 86.41, 59.99 87.28 C 56.74 88.16, 54.1 97, 50 97 C 45.9 97, 43.26 88.16, 40.01 87.28 C 36.76 86.41, 30.05 92.75, 26.5 90.7 C 22.95 88.65, 25.09 79.68, 22.71 77.29 C 20.32 74.91, 11.35 77.05, 9.3 73.5 C 7.25 69.95, 13.59 63.24, 12.72 59.99 C 11.84 56.74, 3 54.1, 3 50 C 3 45.9, 11.84 43.26, 12.72 40.01 C 13.59 36.76, 7.25 30.05, 9.3 26.5 C 11.35 22.95, 20.32 25.09, 22.71 22.71 C 25.09 20.32, 22.95 11.35, 26.5 9.3 C 30.05 7.25, 36.76 13.59, 40.01 12.72 C 43.26 11.84, 45.9 3, 50 3 C 54.1 3, 56.74 11.84, 59.99 12.72 C 63.24 13.59, 69.95 7.25, 73.5 9.3 C 77.05 11.35, 74.91 20.32, 77.29 22.71 C 79.68 25.09, 88.65 22.95, 90.7 26.5 C 92.75 30.05, 86.41 36.76, 87.28 40.01 C 88.16 43.26, 97 45.9, 97 50 Z',
  'cookie-7':
    'M 96.9 50 C 96.9 57.02, 84.1 60.56, 81.8 65.32 C 79.51 70.07, 84.73 82.29, 79.24 86.67 C 73.76 91.04, 63 83.24, 57.85 84.41 C 52.71 85.59, 46.4 97.29, 39.56 95.72 C 32.72 94.16, 32.12 80.89, 27.99 77.6 C 23.86 74.31, 10.79 76.67, 7.74 70.35 C 4.7 64.03, 14.7 55.28, 14.7 50 C 14.7 44.72, 4.7 35.97, 7.74 29.65 C 10.79 23.33, 23.86 25.69, 27.99 22.4 C 32.12 19.11, 32.72 5.84, 39.56 4.28 C 46.4 2.71, 52.71 14.41, 57.85 15.59 C 63 16.76, 73.76 8.96, 79.24 13.33 C 84.73 17.71, 79.51 29.93, 81.8 34.68 C 84.1 39.44, 96.9 42.98, 96.9 50 Z',
  'cookie-4':
    'M 87.2 50 C 87.2 54.87, 87.62 59.63, 88.8 66.07 C 89.99 72.51, 90.62 81.22, 85.92 85.92 C 81.22 90.62, 72.51 89.99, 66.07 88.8 C 59.63 87.62, 54.87 87.2, 50 87.2 C 45.13 87.2, 40.37 87.62, 33.93 88.8 C 27.49 89.99, 18.78 90.62, 14.08 85.92 C 9.38 81.22, 10.01 72.51, 11.2 66.07 C 12.38 59.63, 12.8 54.87, 12.8 50 C 12.8 45.13, 12.38 40.37, 11.2 33.93 C 10.01 27.49, 9.38 18.78, 14.08 14.08 C 18.78 9.38, 27.49 10.01, 33.93 11.2 C 40.37 12.38, 45.13 12.8, 50 12.8 C 54.87 12.8, 59.63 12.38, 66.07 11.2 C 72.51 10.01, 81.22 9.38, 85.92 14.08 C 90.62 18.78, 89.99 27.49, 88.8 33.93 C 87.62 40.37, 87.2 45.13, 87.2 50 Z',
  'clover-4':
    'M 75 50 C 75 53.27, 80.48 57.31, 84.65 64.35 C 88.81 71.39, 89.98 80.73, 85.36 85.36 C 80.73 89.98, 71.39 88.81, 64.35 84.65 C 57.31 80.48, 53.27 75, 50 75 C 46.73 75, 42.69 80.48, 35.65 84.65 C 28.61 88.81, 19.27 89.98, 14.64 85.36 C 10.02 80.73, 11.19 71.39, 15.35 64.35 C 19.52 57.31, 25 53.27, 25 50 C 25 46.73, 19.52 42.69, 15.35 35.65 C 11.19 28.61, 10.02 19.27, 14.64 14.64 C 19.27 10.02, 28.61 11.19, 35.65 15.35 C 42.69 19.52, 46.73 25, 50 25 C 53.27 25, 57.31 19.52, 64.35 15.35 C 71.39 11.19, 80.73 10.02, 85.36 14.64 C 89.98 19.27, 88.81 28.61, 84.65 35.65 C 80.48 42.69, 75 46.73, 75 50 Z',
  'soft-burst':
    'M 95.3 50 C 95.3 54.74, 79.6 56.3, 78.63 59.3 C 77.65 62.3, 89.44 72.79, 86.65 76.63 C 83.86 80.46, 70.24 72.5, 67.69 74.35 C 65.14 76.2, 68.51 91.62, 64 93.08 C 59.49 94.55, 53.15 80.1, 50 80.1 C 46.85 80.1, 40.51 94.55, 36 93.08 C 31.49 91.62, 34.86 76.2, 32.31 74.35 C 29.76 72.5, 16.14 80.46, 13.35 76.63 C 10.56 72.79, 22.35 62.3, 21.37 59.3 C 20.4 56.3, 4.7 54.74, 4.7 50 C 4.7 45.26, 20.4 43.7, 21.37 40.7 C 22.35 37.7, 10.56 27.21, 13.35 23.37 C 16.14 19.54, 29.76 27.5, 32.31 25.65 C 34.86 23.8, 31.49 8.38, 36 6.92 C 40.51 5.45, 46.85 19.9, 50 19.9 C 53.15 19.9, 59.49 5.45, 64 6.92 C 68.51 8.38, 65.14 23.8, 67.69 25.65 C 70.24 27.5, 83.86 19.54, 86.65 23.37 C 89.44 27.21, 77.65 37.7, 78.63 40.7 C 79.6 43.7, 95.3 45.26, 95.3 50 Z',
  arch: 'M 12 46 A 38 38 0 0 1 88 46 L 88 80 Q 88 94 74 94 L 26 94 Q 12 94 12 80 Z',
};

export const M3_SHAPE_LIST: readonly M3ShapeMeta[] = [
  {
    id: 'scallop-12',
    name: 'Scallop 12',
    labelZh: '十二瓣扇贝',
    description: '12-lobe expressive seal ideal for spotlight badges and rotating backdrops.',
    path: M3_SHAPE_PATHS['scallop-12'],
  },
  {
    id: 'cookie-7',
    name: 'Cookie 7',
    labelZh: '七瓣曲奇',
    description: 'Playful 7-petal scalloped form for tactile avatars and hero callouts.',
    path: M3_SHAPE_PATHS['cookie-7'],
  },
  {
    id: 'cookie-4',
    name: 'Cookie 4',
    labelZh: '四瓣枕形',
    description: 'Soft diagonal cushion geometry bridging squircle and organic curves.',
    path: M3_SHAPE_PATHS['cookie-4'],
  },
  {
    id: 'clover-4',
    name: 'Clover 4',
    labelZh: '四叶草',
    description: 'Pinched 4-leaf organic emblem carrying joyful expressive bounce.',
    path: M3_SHAPE_PATHS['clover-4'],
  },
  {
    id: 'soft-burst',
    name: 'Soft Burst',
    labelZh: '柔光星芒',
    description: '10-point rounded starburst for highlight tags and kinetic accents.',
    path: M3_SHAPE_PATHS['soft-burst'],
  },
  {
    id: 'arch',
    name: 'Arch',
    labelZh: '穹顶拱形',
    description: 'Architectural semicircular dome grounded by soft organic base corners.',
    path: M3_SHAPE_PATHS.arch,
  },
] as const;

export interface M3ShapeProps extends React.SVGProps<SVGSVGElement> {
  title?: string;
}

function createShapeComponent(shapeId: M3ShapeId) {
  const path = M3_SHAPE_PATHS[shapeId];
  return function M3Shape({ className, title, ...props }: M3ShapeProps) {
    const isDecorative = !title && !props['aria-label'];
    return (
      <svg
        viewBox="0 0 100 100"
        fill="currentColor"
        aria-hidden={isDecorative ? true : undefined}
        role={isDecorative ? undefined : 'img'}
        className={cn('block shrink-0', className)}
        {...props}
      >
        {title ? <title>{title}</title> : null}
        <path d={path} />
      </svg>
    );
  };
}

export const Scallop12 = createShapeComponent('scallop-12');
export const Cookie7 = createShapeComponent('cookie-7');
export const Cookie4 = createShapeComponent('cookie-4');
export const Clover4 = createShapeComponent('clover-4');
export const SoftBurst = createShapeComponent('soft-burst');
export const ArchShape = createShapeComponent('arch');

export interface M3ShapeGlyphProps extends M3ShapeProps {
  shape: M3ShapeId;
}

export function M3ShapeGlyph({ shape, className, title, ...props }: M3ShapeGlyphProps) {
  const isDecorative = !title && !props['aria-label'];
  return (
    <svg
      viewBox="0 0 100 100"
      fill="currentColor"
      aria-hidden={isDecorative ? true : undefined}
      role={isDecorative ? undefined : 'img'}
      className={cn('block shrink-0', className)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <path d={M3_SHAPE_PATHS[shape]} />
    </svg>
  );
}
