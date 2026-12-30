import { createWithRemoteLoader } from '@kne/remote-loader';
import { useState } from 'react';
import Fetch from '@kne/react-fetch';
import { App, Button, Card, Flex, Tag } from 'antd';
import { FormOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useIntl } from '@kne/react-intl';
import withLocale from './withLocale';
import { createRequest } from '../MailSetting/utils';
import { MFA_METHODS, splitDuration, toMfaFormData, toMfaPayload } from './utils';
import style from './style.module.scss';

const METHOD_LABELS = { sms: 'MethodSms', email: 'MethodEmail', totp: 'MethodTotp', webauthn: 'MethodWebauthn' };

const formatMaxAge = (formatMessage, maxAge) => {
  const seconds = Number(maxAge) > 0 ? Number(maxAge) : 86400;
  return splitDuration(seconds)
    .map(([id, count]) => formatMessage({ id }, { count }))
    .join(' ');
};

const MfaForm = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@usePreset']
})(({ remoteModules, data, apis, tenantId, renderFooter, onSuccess, onCancel }) => {
  const [FormInfo, usePreset] = remoteModules;
  const { Form, SubmitButton, CancelButton } = FormInfo;
  const { InputNumber, Switch, CheckboxGroup } = FormInfo.fields;
  const { ajax } = usePreset();
  const { message } = App.useApp();
  const { formatMessage } = useIntl();

  const actions = (
    <Flex justify="flex-end" gap={12}>
      <SubmitButton>{formatMessage({ id: 'Save' })}</SubmitButton>
      <CancelButton onClick={onCancel}>{formatMessage({ id: 'Cancel' })}</CancelButton>
    </Flex>
  );

  return (
    <Form
      type="default"
      data={toMfaFormData(data)}
      onSubmit={async formData => {
        const { data: resData } = await ajax(createRequest(apis.save, tenantId, toMfaPayload(formData)));
        if (resData.code !== 0) {
          return;
        }
        message.success(formatMessage({ id: 'SaveSuccess' }));
        onSuccess && onSuccess();
      }}
    >
      <FormInfo
        title={formatMessage({ id: 'MfaSetting' })}
        column={1}
        list={[
          <Switch name="enabled" label={formatMessage({ id: 'MfaEnabled' })} />,
          <CheckboxGroup
            name="methods"
            label={formatMessage({ id: 'MfaMethods' })}
            rule="REQ"
            options={MFA_METHODS.map(value => ({ value, label: formatMessage({ id: METHOD_LABELS[value] }) }))}
          />,
          <InputNumber
            name="maxAgeMinutes"
            label={formatMessage({ id: 'MaxAgeMinutes' })}
            rule="REQ"
            min={0}
            precision={0}
            tips={formatMessage({ id: 'MaxAgeTips' })}
          />
        ]}
      />
      {typeof renderFooter === 'function' ? renderFooter(actions) : actions}
    </Form>
  );
});

const MfaView = ({ data, hasEdit, onEdit }) => {
  const { formatMessage } = useIntl();
  return (
    // part：system-layout 页面内渲染为玻璃卡片
    <Card className="part">
      <div className={style.header}>
        <span className={data?.enabled ? `${style.icon} ${style.iconEnabled}` : style.icon}>
          <SafetyCertificateOutlined />
        </span>
        <div className={style.main}>
          <div className={style.title}>
            {formatMessage({ id: 'MfaTitle' })}
            {data?.enabled ? <Tag color="green">{formatMessage({ id: 'Enabled' })}</Tag> : <Tag>{formatMessage({ id: 'Disabled' })}</Tag>}
          </div>
          <div className={style.description}>{formatMessage({ id: 'MfaDescription' })}</div>
        </div>
        {hasEdit ? (
          <Button type="primary" className={style.edit} icon={<FormOutlined />} onClick={onEdit}>
            {formatMessage({ id: 'Edit' })}
          </Button>
        ) : null}
      </div>
      <dl className={style.fields}>
        <dt>{formatMessage({ id: 'MfaMethods' })}</dt>
        <dd>
          <Flex gap={8} wrap>
            {(data?.methods || ['sms']).map(item => (
              <Tag key={item}>{formatMessage({ id: METHOD_LABELS[item] || 'MethodSms' })}</Tag>
            ))}
          </Flex>
        </dd>
        <dt>{formatMessage({ id: 'MaxAge' })}</dt>
        <dd>{formatMaxAge(formatMessage, data?.maxAge)}</dd>
      </dl>
    </Card>
  );
};

/**
 * 租户 MFA 设置。默认短信；也可勾选邮箱、验证器和本机验证。
 * apis 传 apis.tenant.mfaSetting（租户端）或 apis.tenantAdmin.mfaSetting（管理端，同时传 tenantId）
 * renderFooter(actions) 可把编辑表单的操作按钮放到页面底栏
 */
const MfaSetting = withLocale(({ apis, tenantId, hasEdit = true, renderFooter }) => {
  const [isEdit, setIsEdit] = useState(false);
  return (
    <Fetch
      {...createRequest(apis.detail, tenantId)}
      render={({ data, reload }) => {
        if (isEdit && hasEdit) {
          return (
            <MfaForm
              data={data}
              apis={apis}
              tenantId={tenantId}
              renderFooter={renderFooter}
              onCancel={() => setIsEdit(false)}
              onSuccess={() => {
                setIsEdit(false);
                reload();
              }}
            />
          );
        }
        return <MfaView data={data} hasEdit={hasEdit} onEdit={() => setIsEdit(true)} />;
      }}
    />
  );
});

export default MfaSetting;
