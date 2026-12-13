import * as paper from 'paper/dist/paper-core';
import type { DesignObject } from '../types/design';
import { createObject, uid } from '../types/design';

export type PathBooleanOperation = 'unite' | 'subtract' | 'intersect' | 'exclude';
const SUPPORTED_TYPES = new Set<DesignObject['type']>(['rect', 'shape', 'circle', 'path']);

function toPath(scope: paper.PaperScope, object: DesignObject): paper.PathItem {
  if (!SUPPORTED_TYPES.has(object.type)) throw new Error(`Boolean operations do not support ${object.type} objects`);
  let path: paper.PathItem;
  if (object.type === 'circle') {
    path = new scope.Path.Ellipse(new scope.Rectangle(new scope.Point(0, 0), new scope.Size(object.width, object.height)));
  } else if (object.type === 'rect' || object.type === 'shape') {
    const radius = object.shapeKind === 'rounded' ? Math.min(16, object.width / 4, object.height / 4) : 0;
    path = new scope.Path.Rectangle(new scope.Rectangle(new scope.Point(0, 0), new scope.Size(object.width, object.height)), new scope.Size(radius, radius));
  } else {
    if (!object.svg) throw new Error(`Path "${object.name}" is missing path data`);
    path = scope.PathItem.create(object.svg);
  }
  if (path.bounds.width <= 0 || path.bounds.height <= 0) throw new Error(`Object "${object.name}" has no closed area`);
  const localBounds = path.bounds.clone();
  path.scale(object.width / localBounds.width, object.height / localBounds.height, localBounds.topLeft);
  path.translate(new scope.Point(object.x - path.bounds.x, object.y - path.bounds.y));
  const center = path.bounds.center;
  if (object.flipX) path.scale(-1, 1, center);
  if (object.flipY) path.scale(1, -1, center);
  if (object.rotation) path.rotate(object.rotation, center);
  return path;
}

export function booleanPathOperation(objects: DesignObject[], operation: PathBooleanOperation): DesignObject {
  if (objects.length !== 2) throw new Error('Select exactly two objects for a path operation');
  const [left, right] = objects;
  const scope = new paper.PaperScope();
  scope.setup(document.createElement('canvas'));
  try {
    const first = toPath(scope, left);
    const second = toPath(scope, right);
    let result: paper.PathItem;
    if (operation === 'unite') result = first.unite(second, { insert: false });
    else if (operation === 'subtract') result = first.subtract(second, { insert: false });
    else if (operation === 'intersect') result = first.intersect(second, { insert: false });
    else result = first.exclude(second, { insert: false });
    const bounds = result.bounds.clone();
    if (bounds.width <= 0 || bounds.height <= 0 || !result.pathData) throw new Error('This operation produced an empty path');
    result.translate(new scope.Point(-bounds.x, -bounds.y));
    return createObject({
      id: uid('obj'), type: 'path', name: `${operation} result`,
      x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height,
      rotation: 0, opacity: Math.min(left.opacity, right.opacity), visible: true, locked: false,
      fill: left.fill, stroke: left.stroke, strokeWidth: left.strokeWidth,
      svg: result.pathData, shadow: null, layerId: left.layerId === right.layerId ? left.layerId : undefined,
    });
  } finally {
    scope.project.clear();
  }
}
