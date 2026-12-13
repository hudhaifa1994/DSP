import { uid, type DesignDocument } from '../types/design';

export type ProofStatus = 'draft' | 'in-review' | 'approved';
export interface ProofComment {
  id: string;
  text: string;
  author: string;
  createdAt: string;
  objectId?: string;
}
const STATUS_KEY = 'proof.status';
const COMMENTS_KEY = 'proof.comments';
const MAX_COMMENTS = 500;

export function getProofStatus(doc: DesignDocument): ProofStatus {
  const value = doc.metadata[STATUS_KEY];
  return value === 'in-review' || value === 'approved' ? value : 'draft';
}

export function getProofComments(doc: DesignDocument): ProofComment[] {
  try {
    const value: unknown = JSON.parse(doc.metadata[COMMENTS_KEY] || '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is ProofComment => !!item && typeof item.id === 'string'
      && typeof item.text === 'string' && typeof item.author === 'string' && typeof item.createdAt === 'string'
      && (item.objectId === undefined || typeof item.objectId === 'string')).slice(-MAX_COMMENTS);
  } catch {
    return [];
  }
}

export function setProofStatus(doc: DesignDocument, status: ProofStatus): DesignDocument {
  const next = structuredClone(doc);
  next.metadata[STATUS_KEY] = status;
  next.metadata['proof.statusUpdatedAt'] = new Date().toISOString();
  return next;
}

export function addProofComment(doc: DesignDocument, text: string, author: string, objectId?: string): DesignDocument {
  const cleanText = text.trim().slice(0, 2000);
  const cleanAuthor = author.trim().slice(0, 80) || 'Reviewer';
  if (!cleanText) throw new Error('Comment cannot be empty');
  const next = structuredClone(doc);
  const comments = getProofComments(next);
  comments.push({ id: uid('comment'), text: cleanText, author: cleanAuthor, createdAt: new Date().toISOString(), ...(objectId ? { objectId } : {}) });
  next.metadata[COMMENTS_KEY] = JSON.stringify(comments.slice(-MAX_COMMENTS));
  return next;
}
