import { useRef, useState } from 'react';
import { Button, Col, Row, Space } from 'antd';
import { createWithRemoteLoader } from '@kne/remote-loader';
import classnames from 'classnames';
import get from 'lodash/get';
import commonStyle from '../style.module.scss';
import { LeftOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { assignAccountLink } from '../accountQuery';
import style from './style.module.scss';
import { useIntl } from '@kne/react-intl';
import withLocale from '../withLocale';
import AccountLanguage from '../AccountLanguage';

const CaptchaButton = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:LoadingButton']
})(({ remoteModules, children, target, onClick, duration = 60, ...props }) => {
  const [FormInfo, LoadingButton] = remoteModules;
  const { useFormContext, formUtils } = FormInfo;
  const { formState } = useFormContext();

  const targetField = formUtils.findField(formState, target);
  const [time, setTime] = useState(0);
  const setCountdown = time => {
    setTime(time);
    const timer = setInterval(() => {
      setTime(time => {
        if (time - 1 === 0) {
          clearInterval(timer);
        }
        return time - 1;
      });
    }, 1000);
  };

  return (
    <LoadingButton
      {...props}
      disabled={get(targetField, 'validate.status') !== 'PASS' || time > 0}
      onClick={async () => {
        const res = onClick && (await onClick());
        res !== false && setCountdown(duration);
      }}
    >
      {time === 0 ? children : `${time}s`}
    </LoadingButton>
  );
});

const RegisterInner = createWithRemoteLoader({
  modules: ['components-core:FormInfo']
})(({ remoteModules, ...p }) => {
  const { formatMessage } = useIntl();
  const { onSubmit, title, guide, systemName, type, sendVerificationCode, loginUrl, topBanner, className, allowLanguageSwitch } = Object.assign(
    {},
    {
      title: formatMessage({ id: 'Register' }),
      type: 'email',
      loginUrl: '',
      allowLanguageSwitch: true,
      sendVerificationCode: () => {
        console.warn('传入sendVerificationCode属性发送验证码');
      }
    },
    p
  );
  const formRef = useRef(null);
  const [FormInfo] = remoteModules;
  const { Form, SubmitButton, fields } = FormInfo;
  const { Input, PhoneNumber } = fields;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const form = (
    <Form type="inner" size="large" ref={formRef} onSubmit={onSubmit}>
      <Button
        className={commonStyle['back-link']}
        type="link"
        size="large"
        icon={<LeftOutlined />}
        onClick={() => {
          navigate(assignAccountLink(loginUrl, searchParams));
        }}
      >
        {formatMessage({ id: 'HasAccountLogin' })}
      </Button>
      <Space className={classnames(commonStyle['form-inner'])} size={38} direction="vertical">
        <div className={commonStyle['title']}>{title}</div>
        <div>
          {type === 'phone' && (
            <PhoneNumber
              name="phone"
              label={formatMessage({ id: 'PhoneCode' })}
              rule="REQ"
              codeType="code"
              realtime
              interceptor="phone-number-string"
            />
          )}
          {type === 'email' && <Input name="email" label={formatMessage({ id: 'Email' })} rule="REQ EMAIL" realtime />}
          <Row align={'bottom'} justify={'space-between'}>
            <Col className={style['code-field']}>
              <Input name="code" label={formatMessage({ id: 'VerificationCode' })} rule="REQ LEN-6 VALIDATE_CODE" />
            </Col>
            <Col>
              <CaptchaButton
                className={style['get-code']}
                type={'link'}
                target={{ name: type }}
                onClick={() => sendVerificationCode({ type, data: get(formRef.current.data, type) })}
              >
                {formatMessage({ id: 'SendCode' })}
              </CaptchaButton>
            </Col>
          </Row>
          <Input.Password name="password" label={formatMessage({ id: 'Password' })} rule="REQ LEN-6-50" />
          <Input.Password name="repeatPwd" label={formatMessage({ id: 'RepeatPassword' })} rule="REQ LEN-6-50 REPEAT-password" />
        </div>
        <SubmitButton block size="large">
          {formatMessage({ id: 'Register' })}
        </SubmitButton>
      </Space>
    </Form>
  );
  return (
    <div className={classnames(commonStyle['out-container'], className)}>
      {topBanner && (
        <div className={commonStyle['top-banner']}>
          <div className={commonStyle['top-banner-inner']}>{systemName}</div>
          {topBanner}
        </div>
      )}
      <div className={commonStyle['out-inner']}>
        {guide ? (
          <div className={style['guide-layout']}>
            <div className={style['guide-side']}>{guide}</div>
            <div className={style['guide-main']}>
              {allowLanguageSwitch ? (
                <div className={style['guide-language']}>
                  <AccountLanguage colorful={false} />
                </div>
              ) : null}
              {form}
            </div>
          </div>
        ) : (
          form
        )}
      </div>
    </div>
  );
});

export default withLocale(RegisterInner);
