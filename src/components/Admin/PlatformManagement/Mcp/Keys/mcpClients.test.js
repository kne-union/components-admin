import { buildMcpUrl, getMcpClients } from './mcpClients';

describe('buildMcpUrl', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    delete window.location;
    window.location = { origin: 'https://platform.example.com' };
  });

  afterEach(() => {
    window.location = originalLocation;
  });

  it('apiUrl 为空时用 origin + /api/v1/mcp', () => {
    expect(buildMcpUrl()).toBe('https://platform.example.com/api/v1/mcp');
    expect(buildMcpUrl('')).toBe('https://platform.example.com/api/v1/mcp');
  });

  it('相对 apiUrl 补 origin', () => {
    expect(buildMcpUrl('/api/v1')).toBe('https://platform.example.com/api/v1/mcp');
  });

  it('绝对 apiUrl 直接拼 /mcp', () => {
    expect(buildMcpUrl('https://api.example.com/api/v1')).toBe('https://api.example.com/api/v1/mcp');
  });
});

describe('getMcpClients', () => {
  it('使用传入的 serverName 作为 mcpServers 键', () => {
    const [cursor] = getMcpClients({
      url: 'https://platform.example.com/api/v1/mcp',
      token: 'id.secret',
      serverName: 'ai-talent-saas'
    });
    const parsed = JSON.parse(cursor.content);
    expect(Object.keys(parsed.mcpServers)).toEqual(['ai-talent-saas']);
    expect(parsed.mcpServers['ai-talent-saas'].url).toBe('https://platform.example.com/api/v1/mcp');
  });
});
