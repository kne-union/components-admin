import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { App } from 'antd';
import { DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import FormFields from '../FormFields';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import createCardRenders from '../components/cardRenders';
import { openOneTimeValue } from '../components/OneTimeValue';
import { useEnvironment } from '../EnvironmentContext';
import {
  COLUMN_WIDTH,
  crudApis,
  environmentFormFromRecord,
  environmentSettingsFromForm,
  mapListFilter,
  normalizeEnvironmentList,
  requestApi
} from '../utils';

const RETENTION_OPTIONS = formatMessage => [
  { value: 'keep', label: formatMessage({ id: 'RetentionKeep' }) },
  { value: 'delete-on-delivery', label: formatMessage({ id: 'RetentionDeleteOnDelivery' }) }
];

const downloadJson = (filename, data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

/** 环境 CRUD；侧栏切换器写 EnvironmentContext，应用列表按当前环境过滤 */
const Environments = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Modal@useModal', 'components-core:FormInfo@useFormModal']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset, useModal, useFormModal] = remoteModules;
    const { apis, ajax } = usePreset();
    const modal = useModal();
    const formModal = useFormModal();
    const { formatMessage } = useIntl();
    const { message } = App.useApp();
    const { current, select } = useEnvironment();

    const toPayload = formData => ({
      name: formData.name,
      region: formData.region || 'default',
      uid: formData.uid,
      settings: environmentSettingsFromForm(formData)
    });

    const exportSnapshot = async item => {
      const { ok, data } = await requestApi(ajax, apis.webhookEnvironment.export, { data: { id: item.id } });
      if (!ok) return;
      downloadJson(`webhook-env-${item.name || item.id}.json`, data);
      message.success(formatMessage({ id: 'EnvironmentExportSuccess' }));
    };

    const importSnapshot = () => {
      formModal({
        title: formatMessage({ id: 'EnvironmentImport' }),
        size: 'default',
        formProps: {
          data: { mode: 'create', dryRun: true, snapshotText: '{\n  \n}' },
          onSubmit: async formData => {
            let snapshot;
            try {
              snapshot = typeof formData.snapshotText === 'string' ? JSON.parse(formData.snapshotText) : formData.snapshotText;
            } catch (error) {
              message.error(formatMessage({ id: 'EnvironmentImportInvalidJson' }));
              return false;
            }
            const { ok, data } = await requestApi(ajax, apis.webhookEnvironment.import, {
              data: {
                snapshot,
                mode: formData.mode || 'create',
                dryRun: !!formData.dryRun,
                targetEnvironmentId: formData.targetEnvironmentId || undefined
              }
            });
            if (!ok) return false;
            if (formData.dryRun) {
              message.success(formatMessage({ id: 'EnvironmentImportDryRunDone' }));
              return false;
            }
            message.success(formatMessage({ id: 'EnvironmentImportSuccess' }));
            if (Array.isArray(data?.secrets) && data.secrets.length) {
              openOneTimeValue({
                modal,
                title: formatMessage({ id: 'EnvironmentImportSecrets' }),
                warning: formatMessage({ id: 'SecretShownOnce' }),
                items: data.secrets.map(item => ({
                  label: item.endpointName || item.endpointUid || item.endpointId,
                  value: item.secret
                }))
              });
            }
          }
        },
        children: (
          <FormFields
            fields={[
              {
                name: 'mode',
                label: formatMessage({ id: 'EnvironmentImportMode' }),
                renderType: 'select',
                options: [
                  { value: 'create', label: formatMessage({ id: 'EnvironmentImportCreate' }) },
                  { value: 'upsert', label: formatMessage({ id: 'EnvironmentImportUpsert' }) }
                ]
              },
              {
                name: 'dryRun',
                label: formatMessage({ id: 'EnvironmentImportDryRun' }),
                renderType: 'switch'
              },
              {
                name: 'snapshotText',
                label: formatMessage({ id: 'EnvironmentSnapshot' }),
                required: true,
                renderType: 'code',
                json: true
              }
            ]}
          />
        )
      });
    };

    return (
      <BizUnit
        isNext
        name="webhook-environment-list"
        page={Object.assign({}, pageProps, { title: formatMessage({ id: 'Environments' }) })}
        apis={Object.assign(crudApis(apis.webhookEnvironment, { toPayload }), {
          list: Object.assign({}, apis.webhookEnvironment.list, {
            transformData: data => normalizeEnvironmentList(data)
          })
        })}
        getColumns={() => [
          { name: 'name', width: COLUMN_WIDTH.name, title: formatMessage({ id: 'EnvironmentName' }), renderType: 'main' },
          { name: 'region', width: COLUMN_WIDTH.kind, title: formatMessage({ id: 'Region' }) },
          {
            name: 'uid',
            width: COLUMN_WIDTH.id,
            title: formatMessage({ id: 'ExternalId' }),
            renderType: 'id',
            getValueOf: item => <CopyText value={item.uid} />
          },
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
          },
          {
            ...props,
            data,
            name: 'export',
            buttonComponent: ActionButton,
            icon: <DownloadOutlined />,
            children: formatMessage({ id: 'EnvironmentExport' }),
            onAction: () => exportSnapshot(data)
          }
        ]}
        options={{
          bizName: formatMessage({ id: 'Environment' }),
          createButtonProps: { children: formatMessage({ id: 'CreateEnvironment' }) },
          keywordFilterName: 'name',
          keywordFilterLabel: formatMessage({ id: 'EnvironmentName' }),
          mapFilterValue: mapListFilter,
          saveData: data => environmentFormFromRecord(data),
          tableProps: Object.assign(
            {
              buttonGroup: {
                list: [
                  {
                    buttonComponent: ActionButton,
                    icon: <UploadOutlined />,
                    children: formatMessage({ id: 'EnvironmentImport' }),
                    onAction: importSnapshot
                  }
                ]
              }
            },
            createCardRenders(item => ({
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
          )
        }}
      />
    );
  })
);

export default Environments;
