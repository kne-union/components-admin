import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import createCardRenders from '../components/cardRenders';
import WithApplications from '../components/WithApplications';
import { crudApis, getApplicationName, mapListFilter, toApplicationOptions, COLUMN_WIDTH } from '../utils';

const ChannelList = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Filter']
})(({ remoteModules, baseUrl, pageProps = {}, applications }) => {
  const [usePreset, Filter] = remoteModules;
  const { SuperSelectFilterItem } = Filter.fields;
  const { apis } = usePreset();
  const { formatMessage } = useIntl();

  return (
    <BizUnit
      isNext
      name="webhook-channel-list"
      page={Object.assign({ title: formatMessage({ id: 'Channels' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
      apis={crudApis(apis.webhookChannel)}
      getColumns={() => [
        { name: 'name', width: COLUMN_WIDTH.name, title: formatMessage({ id: 'ChannelName' }), renderType: 'main' },
        {
          name: 'applicationId',
          width: COLUMN_WIDTH.application,
          title: formatMessage({ id: 'Application' }),
          getValueOf: item => getApplicationName(applications, item.applicationId)
        },
        { name: 'description', width: COLUMN_WIDTH.description, title: formatMessage({ id: 'Description' }), renderType: 'description' }
      ]}
      getFormInner={({ action }) => (
        <FormFields
          fields={[
            {
              name: 'applicationId',
              label: formatMessage({ id: 'Application' }),
              required: true,
              renderType: 'select',
              options: toApplicationOptions(applications),
              disabled: action === 'edit'
            },
            {
              name: 'name',
              label: formatMessage({ id: 'ChannelName' }),
              required: true,
              placeholder: 'email',
              tips: formatMessage({ id: 'ChannelNameTips' })
            },
            { name: 'description', label: formatMessage({ id: 'Description' }), renderType: 'textarea' }
          ]}
        />
      )}
      getActionList={({ data }) => [
        { name: 'remove', reset: () => ({ confirmMessage: formatMessage({ id: 'DeleteChannelConfirm' }, { name: data.name }) }) }
      ]}
      filter={{
        list: [
          {
            type: SuperSelectFilterItem,
            props: { name: 'applicationId', label: formatMessage({ id: 'Application' }), single: true, options: toApplicationOptions(applications) }
          }
        ]
      }}
      options={{
        bizName: formatMessage({ id: 'Channel' }),
        createButtonProps: { children: formatMessage({ id: 'CreateChannel' }) },
        keywordFilterName: 'name',
        keywordFilterLabel: formatMessage({ id: 'ChannelName' }),
        mapFilterValue: mapListFilter,
        tableProps: createCardRenders(item => ({
          title: item.name,
          subtitle: getApplicationName(applications, item.applicationId),
          description: item.description
        }))
      }}
    />
  );
});

const Channels = withLocale(props => (
  <WithApplications>{({ applications }) => <ChannelList {...props} applications={applications} />}</WithApplications>
));

export default Channels;
