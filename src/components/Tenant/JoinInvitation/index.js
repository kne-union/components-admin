import classnames from 'classnames';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useEffect, useRef, useState } from 'react';
import { Button, Result, Typography } from 'antd';
import { ArrowRightOutlined, MailOutlined } from '@ant-design/icons';
import Fetch from '@kne/react-fetch';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Page } from '@kne/system-layout';
import CompanySummary from './CompanySummary';
import EmployeeSummary from './EmployeeSummary';
import JoinSuccess from './JoinSuccess';
import TenantPageShell from '../TenantPageShell';
import isManagedTenant from '../isManagedTenant';

import withLocale from '../withLocale';
import { withPublicUrl } from '../../../utils/publicUrl';
import { clearJoinInvite, invalidateJoinInvite, persistJoinInviteFromLocation, readJoinInvite } from '../../Account/joinInvite';
import { useIntl } from '@kne/react-intl';
import style from './style.module.scss';

const STEPS = ['ConfirmCompanyInfo', 'ConfirmEmployeeInfo', 'Complete'];

const StepProgress = withLocale(({ current }) => {
  const { formatMessage } = useIntl();
  return (
    <div className={style.progress}>
      <div className={style.progressText}>
        <span className={style.progressIndex}>{formatMessage({ id: 'JoinStepProgress' }, { current: current + 1, total: STEPS.length })}</span>
        <span className={style.progressTitle}>{formatMessage({ id: STEPS[current] })}</span>
      </div>
      <div className={style.progressBar}>
        {STEPS.map((id, index) => (
          <span key={id} className={classnames(style.progressSegment, { [style.progressSegmentDone]: index <= current })} />
        ))}
      </div>
    </div>
  );
});

const InviteExpired = ({ invite, title, subTitle, wrapContent }) => {
  useEffect(() => {
    invalidateJoinInvite(invite);
  }, [invite]);
  return wrapContent(
    <div className={style.errorCenter}>
      <Result status="error" title={title} subTitle={subTitle} />
    </div>
  );
};

const JoinInvitation = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:LoadingButton']
})(({ remoteModules, baseUrl = '', tenantPath: propsTenantPath, invite: propsInvite, systemName, systemLogo, embedded, children }) => {
  const [usePreset, LoadingButton] = remoteModules;
  const [current, setCurrent] = useState(0);
  const [entering, setEntering] = useState(false);
  const enteringRef = useRef(false);
  const { formatMessage } = useIntl();
  const { apis, ajax, oidc } = usePreset();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const invite = propsInvite || searchParams.get('invite') || readJoinInvite()?.invite;
  const tenantPath = withPublicUrl(propsTenantPath || `${baseUrl}/tenant`);

  useEffect(() => {
    persistJoinInviteFromLocation();
  }, []);

  // embedded：嵌入宿主 Page（如 @kne/system-layout）时只渲染内容，不带登录外壳
  // footer 挂在 SimpleBar 外，避免操作条跟着内容滚走
  const wrapContent = (content, footer) =>
    embedded ? (
      content
    ) : (
      <TenantPageShell systemName={systemName} systemLogo={systemLogo} footer={footer}>
        {content}
      </TenantPageShell>
    );

  const renderError = (title, subTitle) => (
    <InviteExpired invite={invite} title={title} subTitle={subTitle} wrapContent={wrapContent} />
  );

  // 与 SelectTenant 一致：先写默认租户，再按是否托管决定 OIDC 换令牌或直进
  const enterJoinedTenant = async tenant => {
    if (!tenant?.id || enteringRef.current) {
      return;
    }
    enteringRef.current = true;
    setEntering(true);
    const tenantId = tenant.id;
    const { data: resData } = await ajax(Object.assign({}, apis.tenant.switchDefaultTenant, { data: { tenantId } }));
    if (resData.code !== 0) {
      enteringRef.current = false;
      setEntering(false);
      return;
    }
    if (oidc && !isManagedTenant(tenant)) {
      oidc.switchTenant(tenantId, { returnTo: tenantPath });
      return;
    }
    window.location.href = tenantPath;
  };

  const renderStepActions = tenant => {
    if (current === 0) {
      return (
        <Button type="primary" size="large" className={style.footerBtn} onClick={() => setCurrent(1)}>
          {formatMessage({ id: 'NextStep' })}
        </Button>
      );
    }
    if (current === 1) {
      return (
        <>
          <Button size="large" className={style.footerBtn} onClick={() => setCurrent(0)}>
            {formatMessage({ id: 'StepBack' })}
          </Button>
          <LoadingButton
            type="primary"
            size="large"
            className={style.footerBtn}
            onClick={async () => {
              const { data: resData } = await ajax(
                Object.assign({}, apis.tenant.join, {
                  data: { invite }
                })
              );
              if (resData.code !== 0) {
                invalidateJoinInvite(invite);
                navigate(`${baseUrl}/login-tenant`);
                return;
              }
              clearJoinInvite();
              // 加入成功立刻写入默认租户，进入系统时不会落回旧租户
              const joinedId = resData.data?.tenantId || resData.data?.tenant?.id || tenant?.id;
              if (joinedId) {
                await ajax(Object.assign({}, apis.tenant.switchDefaultTenant, { data: { tenantId: joinedId } }));
              }
              setCurrent(2);
            }}>
            {formatMessage({ id: 'ConfirmJoin' })}
          </LoadingButton>
        </>
      );
    }
    return null;
  };

  const pageProps = {
    children: (
      <Fetch
        {...Object.assign({}, apis.tenant.parseJoinToken, {
          data: { invite }
        })}
        error={error => renderError(error || formatMessage({ id: 'InviteLinkExpired' }), formatMessage({ id: 'ContactAdmin' }))}
        render={({ data }) => {
          const { tenant, tenantUser } = data;
          if (!(tenant && tenant.status === 'open' && tenantUser && tenantUser.status === 'open')) {
            return renderError(formatMessage({ id: 'InviteLinkExpired' }), formatMessage({ id: 'ContactAdmin' }));
          }
          const companyName = data.company?.name || '';
          const onEnter = () => enterJoinedTenant(tenant);

          if (current === 2) {
            const successBody = (
              <div className={classnames(style.join, { [style.joinEmbedded]: embedded })}>
                <JoinSuccess
                  company={data.company}
                  tenantUser={tenantUser}
                  positionList={data.positionList}
                  onEnter={onEnter}
                  entering={entering}
                  actionsInFooter={embedded}
                />
              </div>
            );
            if (embedded) {
              return (
                <>
                  {successBody}
                  <Page.Footer>
                    <LoadingButton type="primary" size="large" className={style.footerBtn} loading={entering} onClick={onEnter}>
                      {formatMessage({ id: 'EnterDirectly' })}
                      <ArrowRightOutlined />
                    </LoadingButton>
                  </Page.Footer>
                </>
              );
            }
            return wrapContent(successBody);
          }

          const actions = renderStepActions(tenant);
          const body = (
            <div className={classnames(style.join, { [style.joinEmbedded]: embedded })}>
              <header className={style.header}>
                <span className={style.eyebrow}>
                  <MailOutlined />
                  {formatMessage({ id: 'InviteEyebrow' })}
                </span>
                <Typography.Title level={4} className={style.title}>
                  {formatMessage({ id: 'InviteYouJoin' }, { name: companyName })}
                </Typography.Title>
                <Typography.Text type="secondary">{formatMessage({ id: 'InviteJoinSubtitle' })}</Typography.Text>
              </header>

              <StepProgress current={current} />

              <main className={style.main}>
                {current === 0 && (
                  <>
                    <div className={style.stepHint}>{formatMessage({ id: 'ConfirmCompanyInfoHint' })}</div>
                    <CompanySummary data={data.company} />
                  </>
                )}
                {current === 1 && (
                  <>
                    <div className={style.stepHint}>{formatMessage({ id: 'ConfirmEmployeeInfoHint' })}</div>
                    <EmployeeSummary data={tenantUser} positionList={data.positionList} />
                  </>
                )}
              </main>
            </div>
          );

          if (embedded) {
            return (
              <>
                {body}
                {actions ? <Page.Footer>{actions}</Page.Footer> : null}
              </>
            );
          }

          return wrapContent(body, actions ? <footer className={style.footer}>{actions}</footer> : null);
        }}
      />
    )
  };

  if (typeof children === 'function') {
    return children(pageProps);
  }

  return pageProps.children;
});

export default withLocale(JoinInvitation);
