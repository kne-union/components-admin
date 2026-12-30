import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useNavigate } from 'react-router-dom';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import FormFields from '../FormFields';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import StatusTag from '../components/StatusTag';
import createCardRenders from '../components/cardRenders';
import { useEnvironment } from '../EnvironmentContext';
import { RESOURCE_STATUS, getStatus, toOptions } from '../enums';
import { crudApis, mapListFilter, COLUMN_WIDTH } from '../utils';

const Applications = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Filter']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset, Filter] = remoteModules;
    const { SuperSelectFilterItem, InputFilterItem } = Filter.fields;
    const { apis } = usePreset();
    const { formatMessage } = useIntl();
    const navigate = useNavigate();
    const { current: environment } = useEnvironment();

    const toPage = (path, item) =>
      navigate(`${baseUrl}/${path}?applicationId=${encodeURIComponent(item.id)}&applicationName=${encodeURIComponent(item.name || '')}`);

    const formatThrottle = value => (value ? formatMessage({ id: 'RatePerSecond' }, { value }) : formatMessage({ id: 'Unlimited' }));

    const withEnvironment = formData =>
      Object.assign({}, formData, environment?.id != null ? { environmentId: environment.id, region: environment.region || formData.region } : {});

    return (
      <BizUnit
        isNext
        name={`webhook-application-list-${environment?.id || 'all'}`}
        page={Object.assign({}, pageProps, { title: formatMessage({ id: 'Applications' }) })}
        apis={crudApis(apis.webhookApplication, { toPayload: withEnvironment })}
        getColumns={() => [
          {
            name: 'name',
            width: COLUMN_WIDTH.name,
            title: formatMessage({ id: 'ApplicationName' }),
            renderType: 'main',
            onClick: ({ colItem }) => toPage('endpoints', colItem)
          },
          {
            name: 'uid',
            width: COLUMN_WIDTH.id,
            title: formatMessage({ id: 'ExternalId' }),
            renderType: 'id',
            getValueOf: item => <CopyText value={item.uid} />
          },
          { name: 'description', width: COLUMN_WIDTH.description, title: formatMessage({ id: 'Description' }), renderType: 'description' },
          {
            name: 'throttleRate',
            width: COLUMN_WIDTH.number,
            title: formatMessage({ id: 'ThrottleRate' }),
            getValueOf: item => formatThrottle(item.throttleRate)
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
              { name: 'name', label: formatMessage({ id: 'ApplicationName' }), required: true },
              { name: 'uid', label: formatMessage({ id: 'ExternalId' }), tips: formatMessage({ id: 'ExternalIdTips' }) },
              { name: 'description', label: formatMessage({ id: 'Description' }), renderType: 'textarea' },
              {
                name: 'throttleRate',
                label: formatMessage({ id: 'ThrottleRate' }),
                renderType: 'number',
                min: 0,
                tips: formatMessage({ id: 'ThrottleRateTips' })
              }
            ]}
          />
        )}
        getActionList={({ data, ...props }) => [
          { name: 'remove', reset: () => ({ confirmMessage: formatMessage({ id: 'DeleteApplicationConfirm' }, { name: data.name }) }) },
          {
            ...props,
            data,
            buttonComponent: ActionButton,
            children: formatMessage({ id: 'ViewEndpoints' }),
            onAction: () => toPage('endpoints', data)
          },
          {
            ...props,
            data,
            buttonComponent: ActionButton,
            children: formatMessage({ id: 'ViewMessages' }),
            onAction: () => toPage('messages', data)
          },
          {
            ...props,
            data,
            buttonComponent: ActionButton,
            children: formatMessage({ id: 'GeneratePortalLink' }),
            onAction: () => toPage('portal', data)
          }
        ]}
        filter={{
          list: [
            {
              type: SuperSelectFilterItem,
              props: { name: 'status', label: formatMessage({ id: 'Status' }), single: true, options: toOptions(RESOURCE_STATUS, formatMessage) }
            },
            {
              type: InputFilterItem,
              props: { name: 'region', label: formatMessage({ id: 'Region' }), placeholder: formatMessage({ id: 'RegionTips' }) }
            }
          ]
        }}
        options={{
          bizName: formatMessage({ id: 'Application' }),
          createButtonProps: { children: formatMessage({ id: 'CreateApplication' }) },
          keywordFilterName: 'name',
          keywordFilterLabel: formatMessage({ id: 'ApplicationName' }),
          // 侧栏环境只按 environmentId；region 留给独立筛选项，避免历史应用 region 不一致时隐身
          mapFilterValue: (value, getFilterValue) => {
            const params = mapListFilter(value, getFilterValue);
            if (environment?.id != null) {
              params.environmentId = environment.id;
            }
            return params;
          },
          tableProps: createCardRenders(item => ({
            title: item.name,
            extra: <StatusTag {...getStatus(RESOURCE_STATUS, item.status, formatMessage)} />,
            subtitle: item.uid ? <CopyText value={item.uid} /> : null,
            description: item.description,
            fields: [{ label: formatMessage({ id: 'ThrottleRate' }), value: formatThrottle(item.throttleRate) }]
          }))
        }}
      />
    );
  })
);

export default Applications;
