import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useNavigate } from 'react-router-dom';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import ActionButton from '../components/ActionButton';
import StatusTag from '../components/StatusTag';
import createCardRenders from '../components/cardRenders';
import { RESOURCE_STATUS, getStatus, toOptions } from '../enums';
import { crudApis, mapListFilter, COLUMN_WIDTH } from '../utils';

const Streams = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset] = remoteModules;
    const { apis } = usePreset();
    const { formatMessage } = useIntl();
    const navigate = useNavigate();

    const toSinks = item => navigate(`${baseUrl}/streams/sinks?streamId=${encodeURIComponent(item.id)}`);

    return (
      <BizUnit
        isNext
        name="webhook-stream-list"
        page={Object.assign({ title: formatMessage({ id: 'Streams' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
        apis={crudApis(apis.webhookStream)}
        getColumns={() => [
          {
            name: 'name',
            width: COLUMN_WIDTH.name,
            title: formatMessage({ id: 'StreamName' }),
            renderType: 'main',
            onClick: ({ colItem }) => toSinks(colItem)
          },
          { name: 'description', width: COLUMN_WIDTH.description, title: formatMessage({ id: 'Description' }), renderType: 'description' },
          {
            name: 'sinkTypes',
            width: COLUMN_WIDTH.tags,
            title: formatMessage({ id: 'Sinks' }),
            renderType: 'tagList',
            getValueOf: item => (item.sinkTypes || []).map(text => ({ type: 'default', text }))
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
              { name: 'name', label: formatMessage({ id: 'StreamName' }), required: true },
              { name: 'description', label: formatMessage({ id: 'Description' }), renderType: 'textarea' },
              { name: 'status', label: formatMessage({ id: 'Status' }), renderType: 'select', options: toOptions(RESOURCE_STATUS, formatMessage) }
            ]}
          />
        )}
        getActionList={({ data, ...props }) => [
          { name: 'remove', reset: () => ({ confirmMessage: formatMessage({ id: 'DeleteStreamConfirm' }, { name: data.name }) }) },
          { ...props, data, buttonComponent: ActionButton, children: formatMessage({ id: 'ManageSinks' }), onAction: () => toSinks(data) }
        ]}
        options={{
          bizName: formatMessage({ id: 'Stream' }),
          createButtonProps: { children: formatMessage({ id: 'CreateStream' }) },
          createFormModalProps: { formProps: { data: { status: 'active' } } },
          keywordFilterName: 'name',
          keywordFilterLabel: formatMessage({ id: 'StreamName' }),
          mapFilterValue: mapListFilter,
          tableProps: createCardRenders(item => ({
            title: item.name,
            extra: <StatusTag {...getStatus(RESOURCE_STATUS, item.status, formatMessage)} />,
            description: item.description,
            onClick: () => toSinks(item)
          }))
        }}
      />
    );
  })
);

export default Streams;
