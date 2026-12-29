import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import withLocale from '../withLocale';
import { APP_PATTERN, isValidOrigins } from '../center';
import { getLabel } from '../schema';

const FormInner = createWithRemoteLoader({ modules: ['components-core:FormInfo'] })(
  withLocale(({ remoteModules, editing }) => {
    const [FormInfo] = remoteModules;
    const { Input, InputNumber, TextArea, Switch } = FormInfo.fields;
    const { formatMessage } = useIntl();
    const t = id => formatMessage({ id });
    const numberProps = editing ? { rule: 'REQ' } : { tips: t('AppDefaultTip') };

    return (
      <FormInfo
        column={1}
        rules={{
          AUDIT_APP: value => ({ result: !value || APP_PATTERN.test(value), errMsg: t('AppIdTip') }),
          AUDIT_ORIGINS: value => ({ result: isValidOrigins(value), errMsg: t('OriginsInvalid') })
        }}
        list={[
          editing ? null : <Input key="app" name="app" label={t('AppId')} rule="REQ AUDIT_APP" tips={t('AppIdTip')} placeholder="order-center" />,
          <Input key="title" name="title" label={getLabel(formatMessage, 'title')} rule="LEN-0-100" />,
          editing ? null : (
            <Input key="env" name="env" label={getLabel(formatMessage, 'env')} rule="LEN-0-32" placeholder="production" tips={t('AppDefaultTip')} />
          ),
          <TextArea
            key="allowedOrigins"
            name="allowedOrigins"
            label={getLabel(formatMessage, 'allowedOrigins')}
            rule="AUDIT_ORIGINS"
            tips={t('OriginsTip')}
            placeholder="https://www.example.com"
            autoSize={{ minRows: 2, maxRows: 6 }}
          />,
          <InputNumber
            key="rateLimit"
            name="rateLimit"
            label={getLabel(formatMessage, 'rateLimit')}
            min={60}
            max={10000000}
            step={1000}
            placeholder="120000"
            {...numberProps}
          />,
          <InputNumber
            key="quotaMB"
            name="quotaMB"
            label={getLabel(formatMessage, 'quotaMB')}
            min={1}
            max={10000000}
            step={256}
            placeholder="2048"
            {...numberProps}
          />,
          editing ? <Switch key="enabled" name="enabled" label={t('AppEnable')} /> : null
        ].filter(Boolean)}
      />
    );
  })
);

export default FormInner;
