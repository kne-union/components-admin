import { useMemo } from 'react';
import { App } from 'antd';
import { findSpec, formatChannelName, normalizeOptions, toRuleForm, toRulePayload } from '../alertRules';
import { readStoredApp, resolveApp } from '../center';
import { getAppOptions } from '../components/AppScope';
import { useAudit, useRequest } from '../components/hooks';
import { requestApi, toCompact, toText } from '../utils';
import FormInner, { createRuleRules } from './FormInner';

const EMPTY_OPTIONS = normalizeOptions(null);

/** 告警类型与通道；silent 用于只做单位展示等辅助用途 */
export const useAlertOptions = (silent = false) => {
  const { apis } = useAudit();
  const api = apis.alert?.options;
  const request = useRequest(api, api ? {} : null, 0, silent);
  const options = useMemo(() => (request.data ? normalizeOptions(request.data) : EMPTY_OPTIONS), [request.data]);
  return { request, options };
};

/** 告警规则的操作：测试通知、新建与编辑 */
export const useRuleActions = () => {
  const { apis, ajax, formatMessage, FormInfo, center } = useAudit();
  const formModal = FormInfo.useFormModal();
  const { message } = App.useApp();
  const group = apis.alert?.rule || {};
  const t = (id, values) => formatMessage({ id }, values);

  const test = async ({ app, channels }) => {
    const { ok, data } = await requestApi(ajax, group.test, { data: toCompact({ app, channels }) });
    if (!ok) return;
    const results = data?.results || [];
    if (!results.length) message.warning(t('TestEmpty'));
    results.forEach(({ channel, ok: sent, error }) => {
      const name = formatChannelName(formatMessage, channel);
      if (sent) message.success(t('TestOk', { name }));
      else message.error(t('TestFailed', { name, error: toText(error) }), 6);
    });
  };

  const edit = ({ rule, defaults = {}, options, onSaved }) => {
    const app = center ? resolveApp(center, defaults.app, readStoredApp(apis.app?.list)) : undefined;
    const initial = toRuleForm(rule, options, { ...defaults, app });
    formModal({
      title: t(rule ? 'RuleEdit' : 'RuleCreate'),
      size: 'default',
      autoClose: true,
      formProps: {
        data: initial,
        rules: createRuleRules({ formatMessage, options }),
        onSubmit: async values => {
          if (!findSpec(options, values.type)) return false;
          const { ok } = await requestApi(ajax, group.save, { data: toRulePayload(values, options, rule?.id) });
          if (!ok) return false;
          message.success(t('Saved'));
          onSaved();
        }
      },
      children: (
        <FormInner
          options={options}
          rule={rule}
          initial={initial}
          appOptions={center ? getAppOptions(formatMessage, center, app) : null}
          onTest={test}
        />
      )
    });
  };

  return { group, test, edit, t };
};
