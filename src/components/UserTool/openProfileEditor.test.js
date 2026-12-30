import { buildTenantProfilePayload, resolveProfileTarget } from './openProfileEditor';

describe('resolveProfileTarget', () => {
  it('uses account nickname and avatar when tenant user is absent', () => {
    expect(resolveProfileTarget({ value: { nickname: '林', avatar: 'file-1' } }, { name: '未命名', avatar: 'fallback' })).toEqual({
      kind: 'account',
      data: { avatar: 'file-1', nickname: '林' }
    });
  });

  it('uses tenant name and avatar when tenant user is present', () => {
    const tenantUser = { id: 'tu-1', name: '张伟', avatar: 'file-2' };
    expect(resolveProfileTarget({ tenantUserInfo: tenantUser, value: { nickname: '账号昵称' } }, { name: '展示名' })).toEqual({
      kind: 'tenant',
      tenantUser,
      data: { avatar: 'file-2', nickname: '张伟' }
    });
  });
});

describe('buildTenantProfilePayload', () => {
  it('keeps roles, org ids and name while updating avatar', () => {
    expect(
      buildTenantProfilePayload(
        {
          id: 'tu-1',
          name: '张伟',
          email: 'a@a.com',
          phone: '13800000000',
          description: '简介',
          roles: ['role-1'],
          tenantOrgIds: ['org-1']
        },
        { nickname: '新昵称', avatar: 'file-9' }
      )
    ).toEqual({
      id: 'tu-1',
      name: '张伟',
      avatar: 'file-9',
      email: 'a@a.com',
      phone: '13800000000',
      description: '简介',
      roles: ['role-1'],
      tenantOrgIds: ['org-1']
    });
  });

  it('keeps the tenant user name even when the form nickname changes', () => {
    expect(
      buildTenantProfilePayload(
        {
          id: 'tu-2',
          name: '同步姓名',
          synced: true,
          roles: [{ id: 'role-2' }],
          tenantOrgs: [{ id: 'org-2', name: '研发' }]
        },
        { nickname: '不应写入', avatar: '' }
      ).name
    ).toBe('同步姓名');
  });
});
