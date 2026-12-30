import { SWITCHES, getCapabilities, getCapacity, getConfigPatch, getSwitches, groupField, toFormData } from './config';

describe('Audit 配置转换', () => {
  const config = {
    enabled: true,
    bodyEnabled: true,
    clientEnabled: false,
    logEnabled: true,
    apiSampleRate: 1,
    clientSampleRate: 0.5,
    perfSampleRate: 0.2,
    slowThresholdMs: 1000,
    excludeRoutes: ['/health'],
    countOnlyRoutes: [],
    ignoredRoutes: ['/ping'],
    redactKeys: ['token'],
    retentionDays: { body: 3, event: 30, log: 7 },
    capacityMB: { body: 512, log: 64 }
  };

  it('按后端返回决定可选开关与容量项', () => {
    expect(getSwitches({})).toEqual(SWITCHES.filter(key => key !== 'logEnabled'));
    expect(getSwitches({ logEnabled: false })).toContain('logEnabled');
    expect(getCapacity({})).toEqual(['body', 'light', 'rollup']);
    expect(getCapacity({ capacityMB: { perf: 8 } }, { usage: [{ category: 'log' }] })).toEqual(['body', 'light', 'rollup', 'perf', 'log']);
    expect(getCapacity({ capacityMB: { sourcemap: 1 } })).toEqual(['body', 'light', 'rollup', 'sourcemap']);
    expect(getCapabilities({ planned: ['replay'] })).not.toContain('replay');
    expect(getCapabilities({ issues: true })).toContain('issues');
  });

  it('表单平铺分组字段，补丁只提交变化', () => {
    const form = toFormData(config);
    expect(form[groupField('retentionDays', 'body')]).toBe(3);
    expect(form.excludeRoutes).toEqual([{ value: '/health' }]);
    expect(form.logEnabled).toBe(true);
    expect(getConfigPatch(config, form)).toEqual({});
    expect(
      getConfigPatch(config, {
        ...form,
        apiSampleRate: '',
        excludeRoutes: '/health /ready',
        ignoredRoutes: [{ value: ' /pong ' }, { value: '' }],
        retentionDays_event: 14,
        capacityMB_log: 128
      })
    ).toEqual({
      excludeRoutes: ['/health', '/ready'],
      ignoredRoutes: ['/pong'],
      retentionDays: { event: 14 },
      capacityMB: { log: 128 }
    });
  });
});
