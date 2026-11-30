import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useNavigate } from 'react-router-dom';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import StatusTag from '../components/StatusTag';
import createCardRenders from '../components/cardRenders';
import WithApplications from '../components/WithApplications';
import { openOneTimeValue } from '../components/OneTimeValue';
import { ENDPOINT_STATUS, RESOURCE_STATUS, getStatus } from '../enums';
import { COLUMN_WIDTH, getApplicationName, mapListFilter, requestApi } from '../utils';

const KEY_TYPES = ['polling', 'ingest'];

/** 凭证中心：轮询 API Key 签发 + 入站令牌轮换；按 tab 走真实分页（不是平台管理 API Key） */
const ApiKeyList = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Modal@useModal']
})(({ remoteModules, baseUrl, pageProps = {}, applications }) => {
  const [usePreset, useModal] = remoteModules;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const modal = useModal();
  const navigate = useNavigate();

  const typeLabel = keyType => formatMessage({ id: keyType === 'polling' ? 'ApiKeysPollingTab' : 'ApiKeysIngestTab' });
  const statusOf = item => getStatus(item.keyType === 'polling' ? ENDPOINT_STATUS : RESOURCE_STATUS, item.status, formatMessage);

  const mapPolling = item => ({
    rowKey: `polling-${item.id}`,
    id: item.id,
    keyType: 'polling',
    name: item.name,
    owner: getApplicationName(applications, item.applicationId),
    url: item.url,
    status: item.status
  });

  const mapIngest = item => ({
    rowKey: `ingest-${item.id}`,
    id: item.id,
    keyType: 'ingest',
    name: item.name,
    owner: item.type,
    url: item.ingestUrl,
    status: item.status
  });

  const loader = async ({ params = {}, data = {} } = {}) => {
    const args = Object.assign({}, params, data);
    const currentPage = Math.max(1, Number(args.currentPage) || 1);
    const perPage = Math.max(1, Number(args.perPage) || 20);
    // TablePage「全部」不写 keyType：默认走轮询，避免跨源假分页与静默截断
    const keyType = KEY_TYPES.includes(args.keyType) ? args.keyType : 'polling';
    const listParams = { currentPage, perPage };
    if (args.name) {
      listParams.name = args.name;
    }
    const api = keyType === 'polling' ? apis.webhookPolling.list : apis.webhookIngest.source.list;
    const { ok, data: result } = await requestApi(ajax, api, { params: listParams });
    if (!ok) {
      return { pageData: [], totalCount: 0 };
    }
    const mapper = keyType === 'polling' ? mapPolling : mapIngest;
    return {
      pageData: (result?.pageData || []).map(mapper),
      totalCount: Number(result?.totalCount) || 0
    };
  };

  const issueCredentials = async ({ data }) => {
    const { ok, data: result } = await requestApi(ajax, apis.webhookPolling.credentials, { data: { endpointId: data.id } });
    if (!ok) return;
    openOneTimeValue({
      modal,
      title: formatMessage({ id: 'PollingCredentials' }),
      warning: formatMessage({ id: 'CredentialsShownOnce' }),
      description: formatMessage({ id: 'PollingCredentialsCaption' }),
      items: [
        { label: formatMessage({ id: 'PollingUrl' }), value: result?.url },
        { label: 'API Key', value: result?.apiKey }
      ]
    });
  };

  const rotateToken = async ({ data, onSuccess }) => {
    const { ok, data: result } = await requestApi(ajax, apis.webhookIngest.rotateToken, { data: { sourceId: data.id } });
    if (!ok) return;
    onSuccess?.();
    openOneTimeValue({
      modal,
      title: formatMessage({ id: 'TokenRotated' }),
      warning: formatMessage({ id: 'TokenRotatedWarning' }),
      items: [
        { label: formatMessage({ id: 'IngestUrl' }), value: result?.ingestUrl },
        { label: formatMessage({ id: 'Token' }), value: result?.token }
      ]
    });
  };

  const pollingTabLabel = typeLabel('polling');

  return (
    <BizUnit
      isNext
      name="webhook-credentials-list"
      page={Object.assign({ title: formatMessage({ id: 'ApiKeys' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
      apis={{ list: { loader } }}
      getColumns={() => [
        { name: 'name', width: COLUMN_WIDTH.name, title: formatMessage({ id: 'Name' }), renderType: 'main' },
        {
          name: 'keyType',
          width: COLUMN_WIDTH.kind,
          title: formatMessage({ id: 'KeyType' }),
          renderType: 'tag-short',
          getValueOf: item => ({ type: 'default', text: typeLabel(item.keyType) })
        },
        { name: 'owner', width: COLUMN_WIDTH.application, title: formatMessage({ id: 'KeyOwner' }) },
        { name: 'url', width: COLUMN_WIDTH.url, title: formatMessage({ id: 'Address' }), getValueOf: item => <CopyText value={item.url} /> },
        { name: 'status', width: COLUMN_WIDTH.status, title: formatMessage({ id: 'Status' }), renderType: 'status', getValueOf: statusOf }
      ]}
      getActionList={({ data, ...props }) =>
        data.keyType === 'polling'
          ? [
              { ...props, data, buttonComponent: ActionButton, children: formatMessage({ id: 'IssueCredentials' }), onAction: issueCredentials },
              {
                ...props,
                data,
                buttonComponent: ActionButton,
                children: formatMessage({ id: 'ManagePollingEndpoints' }),
                onAction: () => navigate(`${baseUrl}/polling`)
              }
            ]
          : [
              {
                ...props,
                data,
                buttonComponent: ActionButton,
                children: formatMessage({ id: 'RotateToken' }),
                confirm: formatMessage({ id: 'RotateTokenConfirm' }),
                onAction: rotateToken
              },
              {
                ...props,
                data,
                buttonComponent: ActionButton,
                children: formatMessage({ id: 'ManageIngestSources' }),
                onAction: () => navigate(`${baseUrl}/ingest`)
              }
            ]
      }
      filter={{
        // 默认选中轮询；TablePage 仍可能露出「全部」，无 keyType 时 loader 也按轮询
        defaultValue: [{ name: 'keyType', label: formatMessage({ id: 'KeyType' }), value: { value: 'polling', label: pollingTabLabel } }]
      }}
      options={{
        bizName: formatMessage({ id: 'ApiKeys' }),
        keywordFilterName: 'name',
        keywordFilterLabel: formatMessage({ id: 'Name' }),
        mapFilterValue: mapListFilter,
        tableProps: Object.assign(
          {
            rowKey: 'rowKey',
            tab: {
              name: 'keyType',
              label: formatMessage({ id: 'KeyType' }),
              list: KEY_TYPES.map(value => ({ value, label: typeLabel(value) }))
            }
          },
          createCardRenders(item => ({
            title: item.name,
            extra: <StatusTag {...statusOf(item)} />,
            subtitle: `${typeLabel(item.keyType)} · ${item.owner || '-'}`,
            description: item.url ? <CopyText value={item.url} /> : null
          }))
        )
      }}
    />
  );
});

const ApiKeys = withLocale(props => (
  <WithApplications>{({ applications }) => <ApiKeyList {...props} applications={applications} />}</WithApplications>
));

export default ApiKeys;
