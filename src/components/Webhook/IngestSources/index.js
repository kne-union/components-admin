import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useNavigate } from 'react-router-dom';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import StatusTag from '../components/StatusTag';
import createCardRenders from '../components/cardRenders';
import { openOneTimeValue } from '../components/OneTimeValue';
import { INGEST_PROVIDERS, RESOURCE_STATUS, getStatus, toOptions, toPlainOptions } from '../enums';
import { crudApis, mapListFilter, requestApi, COLUMN_WIDTH } from '../utils';

const IngestSources = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Filter', 'components-core:Modal@useModal']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset, Filter, useModal] = remoteModules;
    const { SuperSelectFilterItem } = Filter.fields;
    const { apis, ajax } = usePreset();
    const { formatMessage } = useIntl();
    const modal = useModal();
    const navigate = useNavigate();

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

    return (
      <BizUnit
        isNext
        name="webhook-ingest-source-list"
        page={Object.assign({ title: formatMessage({ id: 'IngestSources' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
        apis={crudApis(apis.webhookIngest.source)}
        getColumns={() => [
          { name: 'name', width: COLUMN_WIDTH.name, title: formatMessage({ id: 'SourceName' }), renderType: 'main' },
          {
            name: 'type',
            width: COLUMN_WIDTH.kind,
            title: formatMessage({ id: 'Provider' }),
            renderType: 'tag-short',
            getValueOf: item => item.type && { type: 'default', text: item.type }
          },
          {
            name: 'ingestUrl',
            width: COLUMN_WIDTH.url,
            title: formatMessage({ id: 'IngestUrl' }),
            getValueOf: item => <CopyText value={item.ingestUrl} />
          },
          {
            name: 'status',
            width: COLUMN_WIDTH.status,
            title: formatMessage({ id: 'Status' }),
            renderType: 'status',
            getValueOf: item => getStatus(RESOURCE_STATUS, item.status, formatMessage)
          }
        ]}
        getFormInner={() => (
          <FormFields
            fields={[
              { name: 'name', label: formatMessage({ id: 'SourceName' }), required: true },
              {
                name: 'type',
                label: formatMessage({ id: 'Provider' }),
                required: true,
                renderType: 'select',
                options: toPlainOptions(INGEST_PROVIDERS),
                tips: formatMessage({ id: 'ProviderTips' })
              },
              { name: 'uid', label: formatMessage({ id: 'ExternalId' }) }
            ]}
          />
        )}
        getActionList={({ data, ...props }) => [
          { name: 'remove', reset: () => ({ confirmMessage: formatMessage({ id: 'DeleteSourceConfirm' }, { name: data.name }) }) },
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
            children: formatMessage({ id: 'OpenApiKeysPage' }),
            onAction: () => navigate(`${baseUrl}/api-keys`)
          }
        ]}
        filter={{
          list: [
            {
              type: SuperSelectFilterItem,
              props: { name: 'type', label: formatMessage({ id: 'Provider' }), single: true, options: toPlainOptions(INGEST_PROVIDERS) }
            },
            {
              type: SuperSelectFilterItem,
              props: { name: 'status', label: formatMessage({ id: 'Status' }), single: true, options: toOptions(RESOURCE_STATUS, formatMessage) }
            }
          ]
        }}
        options={{
          bizName: formatMessage({ id: 'IngestSource' }),
          createButtonProps: { children: formatMessage({ id: 'CreateIngestSource' }) },
          keywordFilterName: 'name',
          keywordFilterLabel: formatMessage({ id: 'SourceName' }),
          mapFilterValue: mapListFilter,
          tableProps: createCardRenders(item => ({
            title: item.name,
            extra: <StatusTag {...getStatus(RESOURCE_STATUS, item.status, formatMessage)} />,
            subtitle: item.type,
            description: <CopyText value={item.ingestUrl} />
          }))
        }}
      />
    );
  })
);

export default IngestSources;
