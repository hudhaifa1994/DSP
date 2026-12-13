import { describe, expect, it } from 'vitest';
import { addProofComment, getProofComments, getProofStatus, setProofStatus } from '../../src/services/proofReview';
import { createDocument } from '../../src/types/design';

describe('proof review metadata', () => {
  it('stores status and comments in the design document for portable local review', () => {
    const doc = createDocument();
    const inReview = setProofStatus(doc, 'in-review');
    const commented = addProofComment(inReview, 'Increase the Arabic title size', 'Mona', 'object-1');
    const approved = setProofStatus(commented, 'approved');
    expect(getProofStatus(approved)).toBe('approved');
    expect(getProofComments(approved)).toMatchObject([{ text: 'Increase the Arabic title size', author: 'Mona', objectId: 'object-1' }]);
    expect(getProofStatus(doc)).toBe('draft');
    expect(getProofComments(doc)).toEqual([]);
  });

  it('bounds and rejects empty user comments and tolerates invalid stored metadata', () => {
    const doc = createDocument();
    expect(() => addProofComment(doc, '   ', 'Reviewer')).toThrow('Comment cannot be empty');
    const damaged = { ...doc, metadata: { ...doc.metadata, 'proof.comments': '{broken' } };
    expect(getProofComments(damaged)).toEqual([]);
  });
});
