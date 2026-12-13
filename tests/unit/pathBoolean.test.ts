import { describe, expect, it } from 'vitest';
import { booleanPathOperation } from '../../src/design-engine/pathBoolean';
import { createObject } from '../../src/types/design';

function overlappingRects() {
  return [
    createObject({ type: 'rect', name: 'Left', x: 0, y: 10, width: 100, height: 80, fill: '#ef4444' }),
    createObject({ type: 'rect', name: 'Right', x: 50, y: 10, width: 100, height: 80, fill: '#2563eb' }),
  ];
}

describe('path boolean operations', () => {
  it('unites overlapping shapes into one path with the expected bounds', () => {
    const result = booleanPathOperation(overlappingRects(), 'unite');
    expect(result.type).toBe('path');
    expect(result.x).toBeCloseTo(0);
    expect(result.y).toBeCloseTo(10);
    expect(result.width).toBeCloseTo(150);
    expect(result.height).toBeCloseTo(80);
    expect(result.svg).toContain('M');
  });

  it('subtracts and intersects shapes with expected bounds', () => {
    const objects = overlappingRects();
    const subtracted = booleanPathOperation(objects, 'subtract');
    const intersection = booleanPathOperation(objects, 'intersect');
    expect(subtracted.width).toBeCloseTo(50);
    expect(intersection.x).toBeCloseTo(50);
    expect(intersection.width).toBeCloseTo(50);
  });

  it('rejects unsupported object types and invalid selection sizes', () => {
    const image = createObject({ type: 'image', src: 'data:image/png;base64,AA==' });
    expect(() => booleanPathOperation([image, overlappingRects()[0]], 'unite')).toThrow('do not support image');
    expect(() => booleanPathOperation([overlappingRects()[0]], 'unite')).toThrow('exactly two');
  });
});
