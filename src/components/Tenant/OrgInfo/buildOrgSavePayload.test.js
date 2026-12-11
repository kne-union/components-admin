import { buildOrgSavePayload } from './buildOrgSavePayload';

describe('buildOrgSavePayload', () => {
  it('nests top-level leaderPositionId into options and drops top-level field', () => {
    const payload = buildOrgSavePayload(
      { name: 'A', leaderPositionId: '9', leaderUserId: { id: 'u1' }, options: { foo: 1 } },
      { options: { bar: 2 } }
    );
    expect(payload.leaderPositionId).toBeUndefined();
    expect(payload.options).toEqual({ bar: 2, foo: 1, leaderPositionId: '9' });
    expect(payload.leaderUserId).toBe('u1');
    expect(payload.name).toBe('A');
  });

  it('clears leaderPositionId when submitted as empty', () => {
    const payload = buildOrgSavePayload(
      { leaderPositionId: null, leaderUserId: null },
      { options: { leaderPositionId: '9', keep: true } }
    );
    expect(payload.options.leaderPositionId).toBeUndefined();
    expect(payload.options.keep).toBe(true);
    expect(payload.leaderUserId).toBeNull();
  });

  it('keeps existing options when leaderPositionId omitted', () => {
    const payload = buildOrgSavePayload(
      { name: 'B', leaderUserId: '' },
      { options: { leaderPositionId: '3', x: 1 } }
    );
    expect(payload.options).toEqual({ leaderPositionId: '3', x: 1 });
  });
});
