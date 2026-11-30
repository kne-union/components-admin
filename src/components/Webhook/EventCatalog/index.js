import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { App, Flex, Typography } from 'antd';
import { CodeOutlined, ImportOutlined } from '@ant-design/icons';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import openCrudForm from '../openCrudForm';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import RecordDetail from '../components/RecordDetail';
import StatusTag from '../components/StatusTag';
import TagList from '../components/TagList';
import createCardRenders from '../components/cardRenders';
import useTableReload from '../components/useTableReload';
import { RESOURCE_STATUS, getStatus, toOptions } from '../enums';
import { crudApis, mapListFilter, parseJsonText, requestApi, splitList, toJsonText, COLUMN_WIDTH } from '../utils';
import { waitWebhookTask } from '../utils/pollTask';
import style from '../style.module.scss';

const toEventTypePayload = formData => {
  const { example, ...rest } = formData;
  const exampleValue = parseJsonText(example, null);
  return Object.assign({}, rest, {
    featureFlags: splitList(formData.featureFlags),
    schema: parseJsonText(formData.schema, {}),
    examples: exampleValue ? [exampleValue] : []
  });
};

const toEventTypeFormData = item => Object.assign({}, item, { schema: toJsonText(item.schema), example: toJsonText(item.examples?.[0]) });

const EventCatalog = createWithRemoteLoader({
  modules: [
    'components-core:Global@usePreset',
    'components-core:Filter',
    'components-core:FormInfo@useFormModal',
    'components-core:Modal@useModal',
    'components-thirdparty:CodeEditor'
  ]
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset, Filter, useFormModal, useModal, CodeEditor] = remoteModules;
    const { SuperSelectFilterItem } = Filter.fields;
    const { apis, ajax } = usePreset();
    const { formatMessage } = useIntl();
    const { message } = App.useApp();
    const formModal = useFormModal();
    const modal = useModal();
    const { children, reload } = useTableReload();
    const eventTypeApis = apis.webhookEventType;

    const openImport = () =>
      openCrudForm({
        formModal,
        ajax,
        message,
        size: 'default',
        title: formatMessage({ id: 'ImportOpenApi' }),
        api: eventTypeApis.importOpenApi,
        onSuccess: async data => {
          try {
            // 异步任务要等真正执行完再提示「导入完成」，否则入队即提示会误导
            await waitWebhookTask({ ajax, apis, result: data });
            message.success(formatMessage({ id: 'ImportSuccess' }));
          } catch (error) {
            message.error(error.message || formatMessage({ id: 'ImportFailed' }));
          }
          reload();
        },
        transformSubmit: formData => ({ document: parseJsonText(formData.document, {}) }),
        fields: [
          {
            name: 'document',
            label: formatMessage({ id: 'OpenApiDocument' }),
            required: true,
            json: true,
            renderType: 'code',
            tips: formatMessage({ id: 'OpenApiDocumentTips' })
          }
        ]
      });

    const showTypes = async () => {
      const { ok, data } = await requestApi(ajax, eventTypeApis.generateSdk, { data: { lang: 'typescript' } });
      if (!ok) return;
      const code = data?.typescript || data?.code || '';
      modal({
        title: formatMessage({ id: 'TypeDefinitions' }),
        size: 'large',
        footer: null,
        children: (
          <Flex vertical gap={12}>
            <Flex justify="space-between" align="center" gap={12}>
              <Typography.Text type="secondary">{formatMessage({ id: 'TypeDefinitionsCaption' })}</Typography.Text>
              <Typography.Text copyable={{ text: code }} />
            </Flex>
            <div className={style['code-editor']}>
              <CodeEditor
                height={420}
                language="typescript"
                value={code}
                options={{ readOnly: true, fontSize: 13, minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true }}
              />
            </div>
          </Flex>
        )
      });
    };

    const showSchema = item =>
      modal({
        title: item.displayName || item.name,
        size: 'default',
        footer: null,
        children: (
          <RecordDetail
            fields={[
              { label: formatMessage({ id: 'EventType' }), value: <CopyText value={item.name} wrap /> },
              { label: formatMessage({ id: 'Status' }), value: <StatusTag {...getStatus(RESOURCE_STATUS, item.status, formatMessage)} /> },
              { label: formatMessage({ id: 'DisplayName' }), value: item.displayName },
              { label: formatMessage({ id: 'Group' }), value: item.groupName },
              { label: formatMessage({ id: 'FeatureFlags' }), value: <TagList list={item.featureFlags} />, full: true },
              { label: formatMessage({ id: 'Description' }), value: item.description, full: true }
            ]}
            sections={[
              { title: formatMessage({ id: 'JsonSchema' }), data: item.schema || {} },
              { title: formatMessage({ id: 'ExamplePayload' }), data: item.examples?.[0] }
            ]}
          />
        )
      });

    const copyEventType = async ({ data, onSuccess }) => {
      const { ok } = await requestApi(ajax, eventTypeApis.copy, { data: { id: data.id } });
      if (!ok) return;
      message.success(formatMessage({ id: 'CopySuccess' }));
      onSuccess?.();
    };

    return (
      <BizUnit
        isNext
        name="webhook-event-type-list"
        page={Object.assign({ title: formatMessage({ id: 'EventTypes' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
        apis={crudApis(eventTypeApis, { toPayload: toEventTypePayload })}
        getColumns={() => [
          {
            name: 'name',
            width: COLUMN_WIDTH.name,
            title: formatMessage({ id: 'EventType' }),
            renderType: 'main',
            onClick: ({ colItem }) => showSchema(colItem)
          },
          { name: 'displayName', width: COLUMN_WIDTH.name, title: formatMessage({ id: 'DisplayName' }) },
          {
            name: 'groupName',
            width: COLUMN_WIDTH.kind,
            title: formatMessage({ id: 'Group' }),
            renderType: 'tag-short',
            getValueOf: item => item.groupName && { type: 'default', text: item.groupName }
          },
          { name: 'description', width: COLUMN_WIDTH.description, title: formatMessage({ id: 'Description' }), renderType: 'description' },
          {
            name: 'featureFlags',
            width: COLUMN_WIDTH.tags,
            title: formatMessage({ id: 'FeatureFlags' }),
            renderType: 'tagList',
            getValueOf: item => (item.featureFlags || []).map(text => ({ type: 'processing', text }))
          },
          {
            name: 'status',
            width: COLUMN_WIDTH.status,
            title: formatMessage({ id: 'Status' }),
            renderType: 'status',
            getValueOf: item => getStatus(RESOURCE_STATUS, item.status, formatMessage)
          }
        ]}
        getFormInner={({ action }) => (
          <FormFields
            fields={[
              {
                name: 'name',
                label: formatMessage({ id: 'EventType' }),
                required: true,
                placeholder: 'user.signup',
                disabled: action === 'edit',
                tips: formatMessage({ id: 'EventTypeNameTips' })
              },
              { name: 'displayName', label: formatMessage({ id: 'DisplayName' }) },
              { name: 'groupName', label: formatMessage({ id: 'Group' }), placeholder: 'user' },
              { name: 'description', label: formatMessage({ id: 'Description' }), renderType: 'textarea' },
              {
                name: 'featureFlags',
                label: formatMessage({ id: 'FeatureFlags' }),
                renderType: 'tags',
                tips: formatMessage({ id: 'FeatureFlagsTips' })
              },
              { name: 'schema', label: formatMessage({ id: 'JsonSchema' }), renderType: 'code', json: true, placeholder: '{ "type": "object" }' },
              { name: 'example', label: formatMessage({ id: 'ExamplePayload' }), renderType: 'code', json: true }
            ]}
          />
        )}
        getActionList={({ data, ...props }) => [
          { name: 'remove', reset: () => ({ confirmMessage: formatMessage({ id: 'DeleteEventTypeConfirm' }, { name: data.name }) }) },
          { ...props, data, buttonComponent: ActionButton, children: formatMessage({ id: 'ViewSchema' }), onAction: () => showSchema(data) },
          { ...props, data, buttonComponent: ActionButton, children: formatMessage({ id: 'Copy' }), onAction: copyEventType }
        ]}
        filter={{
          list: [
            {
              type: SuperSelectFilterItem,
              props: { name: 'status', label: formatMessage({ id: 'Status' }), single: true, options: toOptions(RESOURCE_STATUS, formatMessage) }
            }
          ]
        }}
        options={{
          bizName: formatMessage({ id: 'EventType' }),
          createButtonProps: { children: formatMessage({ id: 'CreateEventType' }) },
          formSize: 'default',
          saveData: toEventTypeFormData,
          keywordFilterName: 'name',
          keywordFilterLabel: formatMessage({ id: 'EventType' }),
          mapFilterValue: mapListFilter,
          tableProps: Object.assign(
            {
              buttonGroup: {
                list: [
                  { buttonComponent: ActionButton, icon: <ImportOutlined />, children: formatMessage({ id: 'ImportOpenApi' }), onAction: openImport },
                  { buttonComponent: ActionButton, icon: <CodeOutlined />, children: formatMessage({ id: 'TypeDefinitions' }), onAction: showTypes }
                ]
              }
            },
            createCardRenders(item => ({
              title: item.name,
              extra: <StatusTag {...getStatus(RESOURCE_STATUS, item.status, formatMessage)} />,
              subtitle: item.displayName,
              description: item.description,
              fields: [{ label: formatMessage({ id: 'Group' }), value: item.groupName || '-' }]
            }))
          )
        }}
      >
        {children}
      </BizUnit>
    );
  })
);

export default EventCatalog;
