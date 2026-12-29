import BizUnit from '@components/BizUnit';
import ActionButton from '../../Webhook/components/ActionButton';
import createCardRenders from '../../Webhook/components/cardRenders';
import { toAppForm, toAppPayload, toAppRow } from '../center';
import { useAudit } from '../components/hooks';
import { EmptyHint, StatusTag } from '../components/ui';
import { getLabel } from '../schema';
import { requestApi } from '../utils';
import { SecretResult } from './Detail';
import FormInner from './FormInner';
import getColumns, { getOnline, getStatus, getUsage } from './getColumns';

const AppList = () => {
  const { apis, ajax, page, go, center, setCenter, formatMessage, modal } = useAudit();
  const t = id => formatMessage({ id });
  const group = apis.app;
  const open = item => go('/apps/detail', { app: item.app });

  return (
    <BizUnit
      isNext
      name="audit-app-list"
      page={page}
      allowKeywordSearch={false}
      apis={{
        list: {
          loader: async () => {
            const { ok, data } = await requestApi(ajax, group.list);
            if (!ok) throw new Error(t('LoadFailed'));
            const list = Array.isArray(data?.pageData) ? data.pageData : [];
            setCenter({ apps: list, selfApp: data?.selfApp || null });
            return { pageData: list.map(toAppRow), totalCount: list.length };
          }
        },
        create: group.create,
        save: ({ formData, data }) => Object.assign({}, group.save, { data: toAppPayload(formData, data) }),
        setStatus: ({ data }) => Object.assign({}, group.save, { data: { app: data.app, enabled: !data.enabled } }),
        remove: ({ data }) => Object.assign({}, group.remove, { data: { app: data.app } })
      }}
      getColumns={() => getColumns({ formatMessage, onOpen: open })}
      getFormInner={({ action }) => <FormInner editing={action === 'edit'} />}
      getActionList={({ data, ...props }) => [
        { ...props, data, buttonComponent: ActionButton, children: t('AppManage'), onAction: () => open(data) },
        {
          name: 'remove',
          reset: () => ({
            hidden: data.app === center?.selfApp,
            confirmMessage: formatMessage({ id: 'AppRemoveConfirm' }, { app: data.app })
          })
        }
      ]}
      options={{
        bizName: t('AppBiz'),
        createButtonProps: { children: t('AppCreate') },
        openButtonProps: { children: t('AppEnable') },
        closeButtonProps: { children: t('AppDisable') },
        closeMessage: t('AppDisableConfirm'),
        saveData: toAppForm,
        tableProps: {
          rowKey: 'id',
          pagination: { open: false },
          ...createCardRenders(item => ({
            title: item.title || item.app,
            extra: <StatusTag {...getStatus(formatMessage, item)} />,
            subtitle: `${item.app} · ${item.env || '-'}`,
            onClick: () => open(item),
            fields: [
              { label: t('ReportersOnline'), value: getOnline(item) },
              { label: t('StorageUsage'), value: getUsage(item) },
              { label: getLabel(formatMessage, 'rateLimit'), value: item.rateLimit }
            ]
          }))
        },
        // 自行提交创建，以便展示仅返回一次的 secret
        formProps: ({ action, onSuccess }) =>
          action === 'create'
            ? {
                onSubmit: async formData => {
                  const { ok, data } = await requestApi(ajax, group.create, { data: toAppPayload(formData) });
                  if (!ok) return false;
                  if (data?.secret) {
                    modal({
                      title: t('SecretTitle'),
                      size: 'small',
                      footer: null,
                      children: <SecretResult data={data.app} secret={data.secret} formatMessage={formatMessage} />
                    });
                  }
                  onSuccess && onSuccess();
                }
              }
            : {}
      }}
    />
  );
};

const Apps = () => {
  const { center, formatMessage, page, PageTable } = useAudit();
  if (center) return <AppList />;
  // 普通模式没有应用列表，保留页面标题并给出说明
  return (
    <PageTable
      isNext
      name="audit-app-empty"
      page={page}
      columns={[]}
      loader={() => ({ pageData: [], totalCount: 0 })}
      pagination={{ paramsType: 'params', open: false }}
      empty={<EmptyHint text={formatMessage({ id: 'CenterDisabled' })} />}
    />
  );
};

export default Apps;
