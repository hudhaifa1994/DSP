import type { DesignObject } from '../types/design';
export function assignGroup(objects: DesignObject[], ids: string[], groupId: string): DesignObject[] {
  if(ids.length<2) return objects;
  const selected=new Set(ids);
  return objects.map(o=>selected.has(o.id)?{...o,groupId}:{...o});
}
export function expandGroupedSelection(objects: DesignObject[], ids: string[]): string[] {
  const groups=new Set(objects.filter(o=>ids.includes(o.id)&&o.groupId).map(o=>o.groupId!));
  return [...new Set([...ids,...objects.filter(o=>o.groupId&&groups.has(o.groupId)).map(o=>o.id)])];
}
export function clearGroups(objects: DesignObject[], ids: string[]): DesignObject[] {
  const groups=new Set(objects.filter(o=>ids.includes(o.id)&&o.groupId).map(o=>o.groupId!));
  if(!groups.size) return objects;
  return objects.map(o=>{if(!o.groupId||!groups.has(o.groupId))return {...o};const {groupId:_removed,...rest}=o;return rest});
}
