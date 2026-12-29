import { lazy, Suspense } from 'react';
import { Spin } from 'antd';
import AppChildrenRouter from '@kne/app-children-router';
import RemoteLoader from '@kne/remote-loader';
import { Navigate, Routes, Route } from 'react-router-dom';
import OidcAdmin from '@components/OidcAdmin';
import MessageManger from '@components/MessageManger';
import Signature from '@components/Signature';
import withLocale from '../withLocale';
import PlatformMenu from './Menu';
import Mcp from './Mcp';

const Audit = lazy(() => import('@components/Audit'));

/** 应用管理：透传平台左栏 menu（Manager 入口未统一转发时本地挂 List/Detail） */
const AppManagerEntry = ({ baseUrl, menu }) => {
  const moduleBaseUrl = `${baseUrl}/app-manager`;
  return (
    <Routes>
      <Route index element={<RemoteLoader module="components-app-manager:List" baseUrl={moduleBaseUrl} menu={menu} />} />
      <Route path="detail" element={<RemoteLoader module="components-app-manager:Detail" baseUrl={moduleBaseUrl} />} />
    </Routes>
  );
};

/**
 * 平台管理：左栏「文件 / 消息 / 认证 / 密钥 / 应用管理 / 平台关联 / MCP / 审计管理」
 */
const PlatformManagement = withLocale(({ baseUrl, pageProps = {}, mcpServerName = 'mcp' }) => {
  // 与菜单一致：避免 baseUrl 缺失时拼出相对路径 "undefined/oidc"
  const root = (baseUrl || '').replace(/\/$/, '');
  const menu = <PlatformMenu baseUrl={root} />;
  // 与任务管理一致：左侧菜单默认 menuFixed=true，滚动内容区时菜单固定
  const sharedPageProps = Object.assign({ menuFixed: true }, pageProps, { menu });
  const fileBase = `${root}/file`;
  const messageBase = `${root}/message`;
  const oidcBase = `${root}/oidc`;
  const mcpBase = `${root}/mcp`;

  return (
    <AppChildrenRouter
      errorPage
      notFoundPage
      baseUrl={root}
      list={[
        {
          index: true,
          element: <Navigate to={fileBase} replace />
        },
        {
          path: 'file/*',
          element: <RemoteLoader module="components-file-manager:FileListPage" baseUrl={fileBase} pageProps={sharedPageProps} />
        },
        {
          path: 'message/*',
          element: <MessageManger baseUrl={messageBase} pageProps={sharedPageProps} />
        },
        {
          path: 'oidc/*',
          element: <OidcAdmin baseUrl={oidcBase} pageProps={sharedPageProps} />
        },
        {
          path: 'signature',
          element: <Signature pageProps={sharedPageProps} />
        },
        {
          path: 'app-manager/*',
          element: <AppManagerEntry baseUrl={root} menu={menu} />
        },
        {
          path: 'link/*',
          element: <RemoteLoader module="components-app-manager:PlatformLink" menu={menu} menuFixed={sharedPageProps.menuFixed !== false} />
        },
        {
          path: 'mcp/*',
          element: <Mcp baseUrl={mcpBase} pageProps={sharedPageProps} serverName={mcpServerName} />
        },
        {
          path: 'audit/*',
          element: (
            <Suspense fallback={<Spin style={{ display: 'block', margin: '48px auto' }} />}>
              <Audit baseUrl={`${root}/audit`} pageProps={sharedPageProps} />
            </Suspense>
          )
        }
      ]}
    />
  );
});

export default PlatformManagement;
export { PlatformMenu };
export { default as Mcp } from './Mcp';
export { default as McpSettings } from './Mcp/Settings';
