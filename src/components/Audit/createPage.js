import { useLocation, useNavigate } from 'react-router-dom';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import withLocale from './withLocale';
import CenterProvider, { useCenter } from './CenterProvider';
import AppScope from './components/AppScope';
import { AuditContext } from './components/hooks';
import { RequestView } from './components/ui';
import { getEndpoint } from './center';
import { buildPath } from './utils';
import dashboardStyle from '../../utils/dashboard/dashboard.module.scss';

/**
 * 统一页面外壳：注入接口、远程组件与语言。
 * layout 为 table 时由内容自行渲染 Layout@TablePage，页面属性取自上下文的 page
 */
const createPage = ({ titleId, backPath, needApp, layout }, Content) => {
  const AuditPage = createWithRemoteLoader({
    modules: [
      'components-core:Global@usePreset',
      'components-core:Layout@Page',
      'components-core:Layout@TablePage',
      'components-core:TablePage',
      'components-core:TablePage@Table',
      'components-core:Filter',
      'components-core:FormInfo',
      'components-core:StateBar',
      'components-core:Modal@useModal',
      'components-core:Modal@useConfirmModal'
    ]
  })(
    withLocale(({ remoteModules, baseUrl = '', pageProps = {}, publicEndpoint }) => {
      const [usePreset, Page, PageTable, TablePage, Table, Filter, FormInfo, StateBar, useModal, useConfirmModal] = remoteModules;
      const { apis, ajax } = usePreset();
      const { formatMessage } = useIntl();
      const modal = useModal();
      const confirmModal = useConfirmModal();
      const navigate = useNavigate();
      const location = useLocation();
      const { loading, center, setCenter } = useCenter();

      // 记住来源地址，详情页返回时恢复原来的筛选条件
      const go = (path, query, { replace, back = `${location.pathname}${location.search}` } = {}) =>
        navigate(buildPath(baseUrl, path, query), { replace, state: { auditBack: back } });
      const page = {
        ...pageProps,
        title: formatMessage({ id: titleId }),
        backUrl: backPath === undefined ? pageProps.backUrl : location.state?.auditBack || buildPath(baseUrl, backPath)
      };
      const value = {
        apis: apis?.audit || {},
        ajax,
        formatMessage,
        baseUrl,
        page,
        go,
        PageTable,
        TablePage,
        Table,
        Filter,
        FormInfo,
        StateBar,
        modal,
        confirmModal,
        center,
        setCenter
      };
      if (center) value.endpoint = getEndpoint(publicEndpoint, value.apis.app?.list);

      const renderPage = children => (
        <Page {...page}>
          <div className={dashboardStyle.dashboardRoot}>
            <div className={dashboardStyle.section}>{children}</div>
          </div>
        </Page>
      );
      const renderLoading = () => renderPage(<RequestView request={{ loading: true }} />);

      let content = layout === 'table' ? <Content /> : renderPage(<Content />);
      if (loading) content = renderLoading();
      else if (needApp && center) content = <AppScope fallback={renderLoading()}>{content}</AppScope>;

      return <AuditContext.Provider value={value}>{content}</AuditContext.Provider>;
    })
  );
  return props => (
    <CenterProvider>
      <AuditPage {...props} />
    </CenterProvider>
  );
};

export default createPage;
