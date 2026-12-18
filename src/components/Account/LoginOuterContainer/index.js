import { Row, Col, Flex } from 'antd';
import classnames from 'classnames';
import { createWithRemoteLoader } from '@kne/remote-loader';
import LoginIllustration from '@components/LoginIllustration';
import style from './style.module.scss';
import commonStyle from '../style.module.scss';

const renderLogo = logo => {
  if (!logo) {
    return null;
  }
  if (typeof logo === 'string') {
    return <img className={classnames(style['container-left-logo'], 'container-left-logo')} src={logo} alt="logo" />;
  }
  return <span className={classnames(style['container-left-logo'], style['container-left-logo-node'], 'container-left-logo')}>{logo}</span>;
};

/**
 * 右侧面板约定（一次性对齐，勿再拆）：
 * 1. 左右 padding 在滚动内容里 → 滚动条贴白卡片右缘
 * 2. contentAlign（默认 center）：
 *    - center：短表单垂直居中 —— Account 登录/忘记密码、Oidc login/mfa、Callback、ThirdLogin
 *    - start：内容顶对齐 —— 选租户、授权确认、加入邀请（TenantPageShell / Oidc tenant|consent）
 * 3. overlay：钉在白卡片右上角（语言切换等），不跟内容滚
 * 4. container-right-leading：右栏左上角锚点。返回登录要挂在这里，SimpleBar 自己是定位父级，绝对定位的返回按钮放进滚动内容会贴在表单上
 * 5. container-right-back：顶栏左侧，和语言切换同一行。二次验证的返回挂在这里
 * 6. footer：在 SimpleBar 外钉底，滚动区吃剩余高度且可滚；默认仍水平居中（body width:100% + max-width 时居中），start 除外
 * 7. fill（需配合 footer）：内容撑满滚动区高度，由内容自己决定哪一块滚动（如二次验证的方式列表）
 */
const LoginOuterContainer = createWithRemoteLoader({
  modules: ['components-core:Common@SimpleBar']
})(({ remoteModules, className, title, logo, leftInner = <LoginIllustration />, contentAlign = 'center', fill = false, overlay, footer, children }) => {
  const [SimpleBar] = remoteModules;
  return (
    <div className={classnames(className, commonStyle['out-container'], 'account-box')}>
      <div className={commonStyle['top-banner']}>
        <div className={commonStyle['top-banner-inner']}>{title}</div>
        {leftInner}
      </div>
      <div className={commonStyle['out-inner']}>
        <Row wrap={false}>
          <Col className={classnames(style['out-left'], 'container-left')}>
            <Flex gap={16} align="center" className={classnames(style['container-left-content'], 'container-left-content')}>
              {renderLogo(logo)}
              {title && <div className={classnames(style['container-left-title'], 'container-left-title')}>{title}</div>}
            </Flex>
            {leftInner && <div className={classnames(style['container-left-inner'], 'container-left-inner')}>{leftInner}</div>}
          </Col>
          <Col
            className={classnames(style['out-right'], 'container-right', {
              [style['out-right-align-start']]: contentAlign === 'start',
              [style['out-right-with-footer']]: !!footer,
              [style['out-right-fill']]: fill
            })}
            flex={1}>
            <div className={classnames(style['out-right-leading'], 'container-right-leading')} />
            <div className={style['out-right-toolbar']}>
              <div className={classnames(style['out-right-back'], 'container-right-back')} />
              {overlay ? <div className={classnames(style['out-right-overlay'], 'container-right-overlay')}>{overlay}</div> : null}
            </div>
            <div className={classnames(style['out-right-body'], 'container-right-body')}>
              <SimpleBar className={classnames(style['out-right-scroll'], 'container-right-inner')}>
                <div className={style['out-right-pad']}>{children}</div>
              </SimpleBar>
            </div>
            {footer ? <div className={classnames(style['out-right-footer'], 'container-right-footer')}>{footer}</div> : null}
          </Col>
        </Row>
      </div>
    </div>
  );
});

export default LoginOuterContainer;
