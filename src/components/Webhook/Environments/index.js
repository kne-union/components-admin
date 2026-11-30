import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import createCardRenders from '../components/cardRenders';
import { useEnvironment } from '../EnvironmentContext';
import { COLUMN_WIDTH, crudApis, environmentFormFromRecord, environmentSettingsFromForm, mapListFilter, normalizeEnvironmentList } from '../utils';

const RETENTION_OPTIONS = formatMessage => [
  { value: 'keep', label: formatMessage({ id: 'RetentionKeep' }) },
  { value: 'delete-on-delivery', label: formatMessage({ id: 'RetentionDeleteOnDelivery' }) }
];

/** 环境 CRUD；侧栏切换器写 EnvironmentContext，应用列表按当前环境过滤 */
const Environments = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset] = remoteModules;
    const { apis } = usePreset();
    const { formatMessage } = useIntl();
    const { current, select } = useEnvironment();

    const toPayload = formData => ({
      name: formData.name,
      region: formData.region || 'default',
      uid: formData.uid,
      settings: environmentSettingsFromForm(formData)
    });

    return (
      <BizUnit
        isNext
        name="webhook-environment-list"
        page={Object.assign({ title: formatMessage({ id: 'Environments' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
        apis={Object.assign(crudApis(apis.webhookEnvironment, { toPayload }), {
          list: Object.assign({}, apis.webhookEnvironment.list, {
            transformData: data => normalizeEnvironmentList(data)
          })
        })}
        getColumns={() => [
          { name: 'name', width: COLUMN_WIDTH.name, title: formatMessage({ id: 'EnvironmentName' }), renderType: 'main' },
          { name: 'region', width: COLUMN_WIDTH.kind, title: formatMessage({ id: 'Region' }) },
          { name: 'uid', width: COLUMN_WIDTH.id, title: formatMessage({ id: 'ExternalId' }), getValueOf: item => <CopyText value={item.uid} /> },
          {
            name: 'settings',
            width: COLUMN_WIDTH.description,
            title: formatMessage({ id: 'EnvironmentSettings' }),
            getValueOf: item => {
              const settings = item.settings || {};
              const parts = [
                settings.autoDisable === false ? formatMessage({ id: 'AutoDisableOff' }) : formatMessage({ id: 'AutoDisableOn' }),
                settings.retentionPolicy === 'delete-on-delivery'
                  ? formatMessage({ id: 'RetentionDeleteOnDelivery' })
                  : formatMessage({ id: 'RetentionKeep' })
              ];
              return parts.join(' · ');
            }
          }
        ]}
        getFormInner={() => (
          <FormFields
            fields={[
              { name: 'name', label: formatMessage({ id: 'EnvironmentName' }), required: true },
              { name: 'region', label: formatMessage({ id: 'Region' }), tips: formatMessage({ id: 'RegionTips' }) },
              { name: 'uid', label: formatMessage({ id: 'ExternalId' }) },
              {
                name: 'autoDisable',
                label: formatMessage({ id: 'AutoDisable' }),
                renderType: 'switch',
                tips: formatMessage({ id: 'AutoDisableTips' })
              },
              {
                name: 'enableRetry',
                label: formatMessage({ id: 'EnableRetry' }),
                renderType: 'switch'
              },
              {
                name: 'enableTransformations',
                label: formatMessage({ id: 'EnableTransformations' }),
                renderType: 'switch'
              },
              {
                name: 'retentionPolicy',
                label: formatMessage({ id: 'RetentionPolicy' }),
                renderType: 'select',
                options: RETENTION_OPTIONS(formatMessage)
              }
            ]}
          />
        )}
        getActionList={({ data, ...props }) => [
          {
            ...props,
            data,
            buttonComponent: ActionButton,
            children: formatMessage({ id: 'SwitchToEnvironment' }),
            onAction: () => select(data)
          }
        ]}
        options={{
          bizName: formatMessage({ id: 'Environment' }),
          createButtonProps: { children: formatMessage({ id: 'CreateEnvironment' }) },
          keywordFilterName: 'name',
          keywordFilterLabel: formatMessage({ id: 'EnvironmentName' }),
          mapFilterValue: mapListFilter,
          saveData: data => environmentFormFromRecord(data),
          tableProps: createCardRenders(item => ({
            title: item.name,
            subtitle: item.region ? `${formatMessage({ id: 'Region' })}: ${item.region}` : null,
            description: item.uid ? <CopyText value={item.uid} /> : null,
            fields: [
              {
                label: formatMessage({ id: 'Current' }),
                value: current && String(current.id) === String(item.id) ? formatMessage({ id: 'Selected' }) : '-'
              }
            ]
          }))
        }}
      />
    );
  })
);

export default Environments;
